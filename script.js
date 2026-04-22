// Variables globales
let bluetoothDevice = null;
let bluetoothSocket = null;
let isConnected = false;
let currentSpeed = 220;

// Registrar Service Worker
if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js')
        .then(registration => {
            console.log('ServiceWorker registrado:', registration);
            addLog('✅ PWA lista');
        })
        .catch(error => {
            console.log('ServiceWorker falló:', error);
        });
}

// Solicitar instalación de la PWA
let deferredPrompt;
window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    showInstallButton();
});

function showInstallButton() {
    // Opcional: Mostrar botón de instalación
    addLog('📱 Instala la app en tu inicio');
}

// Conectar al robot
async function connectRobot() {
    try {
        addLog('🔍 Buscando robot...');
        
        // NOTA: Web Bluetooth solo funciona con BLE
        // Para Bluetooth Classic, necesitas una alternativa
        
        if ('bluetooth' in navigator) {
            // Intentar conectar vía BLE (si tu ESP32 lo soporta)
            bluetoothDevice = await navigator.bluetooth.requestDevice({
                filters: [{ name: 'ESP32 Armando' }],
                optionalServices: ['0000ffe0-0000-1000-8000-00805f9b34fb']
            });
            
            const server = await bluetoothDevice.gatt.connect();
            // Aquí iría la lógica BLE
            
            setConnected(true);
            addLog('✅ Conectado vía BLE');
        } else {
            // Alternativa: Usar WebSocket si el ESP32 tiene servidor web
            connectViaWebSocket();
        }
        
    } catch (error) {
        console.error('Error de conexión:', error);
        addLog('❌ Error: ' + error.message);
        addLog('💡 Usa modo WiFi o Bluetooth Classic');
    }
}

// Conectar vía WebSocket (alternativa recomendada)
function connectViaWebSocket() {
    const wsUrl = 'ws://192.168.4.1:81'; // IP del ESP32 en modo AP
    
    try {
        bluetoothSocket = new WebSocket(wsUrl);
        
        bluetoothSocket.onopen = () => {
            setConnected(true);
            addLog('✅ Conectado vía WiFi');
        };
        
        bluetoothSocket.onclose = () => {
            setConnected(false);
            addLog('🔌 Desconectado');
        };
        
        bluetoothSocket.onerror = (error) => {
            addLog('❌ Error WiFi: ' + error);
            addLog('💡 Asegúrate de estar conectado al ESP32');
        };
        
    } catch (error) {
        addLog('❌ No se pudo conectar');
    }
}

// Desconectar
function disconnectRobot() {
    if (bluetoothSocket) {
        bluetoothSocket.close();
        bluetoothSocket = null;
    }
    
    if (bluetoothDevice && bluetoothDevice.gatt.connected) {
        bluetoothDevice.gatt.disconnect();
    }
    
    setConnected(false);
    addLog('🔌 Desconectado manualmente');
}

// Enviar comando
function sendCommand(command) {
    if (!isConnected) {
        addLog('⚠️ No hay conexión');
        return;
    }
    
    try {
        if (bluetoothSocket && bluetoothSocket.readyState === WebSocket.OPEN) {
            // Enviar vía WebSocket
            bluetoothSocket.send(command);
            addLog('📤 Enviado: ' + command);
        } else if (bluetoothDevice && bluetoothDevice.gatt.connected) {
            // Enviar vía BLE (implementar según tu servicio)
            addLog('📤 BLE: ' + command);
        } else {
            // Modo simulación
            addLog('🎮 Comando: ' + command);
        }
    } catch (error) {
        addLog('❌ Error al enviar: ' + error);
    }
}

// Actualizar velocidad
function updateSpeed(value) {
    currentSpeed = parseInt(value);
    document.getElementById('speedValue').textContent = currentSpeed;
    addLog('⚡ Velocidad: ' + currentSpeed);
    
    // Enviar nueva velocidad al robot (opcional)
    // sendCommand('v' + currentSpeed);
}

// Actualizar estado de conexión
function setConnected(connected) {
    isConnected = connected;
    const statusDiv = document.getElementById('connectionStatus');
    const btnConnect = document.getElementById('btnConnect');
    const btnDisconnect = document.getElementById('btnDisconnect');
    
    if (connected) {
        statusDiv.className = 'status connected';
        statusDiv.textContent = '🟢 Conectado';
        btnConnect.style.display = 'none';
        btnDisconnect.style.display = 'block';
    } else {
        statusDiv.className = 'status disconnected';
        statusDiv.textContent = '🔴 Desconectado';
        btnConnect.style.display = 'block';
        btnDisconnect.style.display = 'none';
    }
}

// Agregar al log
function addLog(message) {
    const logContainer = document.getElementById('commandLog');
    const logEntry = document.createElement('div');
    logEntry.className = 'log-entry';
    const timestamp = new Date().toLocaleTimeString();
    logEntry.textContent = `[${timestamp}] ${message}`;
    logContainer.appendChild(logEntry);
    logContainer.scrollTop = logContainer.scrollHeight;
    
    // Limitar entradas
    while (logContainer.children.length > 50) {
        logContainer.removeChild(logContainer.firstChild);
    }
}

// Limpiar log
function clearLog() {
    document.getElementById('commandLog').innerHTML = '<div class="log-entry">Log limpiado</div>';
}

// Prevenir zoom en móviles
document.addEventListener('gesturestart', function(e) {
    e.preventDefault();
});

// Manejar orientación de pantalla
window.addEventListener('orientationchange', function() {
    addLog('📱 Orientación: ' + window.orientation);
});

// Notificaciones (opcional)
if ('Notification' in window && Notification.permission === 'granted') {
    new Notification('Robot de Guerra', {
        body: 'App lista para usar',
        icon: 'icon-192.png'
    });
} else if ('Notification' in window) {
    Notification.requestPermission();
}