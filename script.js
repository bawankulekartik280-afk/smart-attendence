// Global state
let currentUser = null;
let currentRole = '';
let qrTimer = null;
let videoStream = null;
let torchEnabled = false;

// Screen management
function showScreen(screenId) {
    // Hide all screens
    document.querySelectorAll('.screen').forEach(screen => {
        screen.classList.remove('active');
    });
    
    // Show target screen
    document.getElementById(screenId)?.classList.add('active');
    
    // Set login role
    if (screenId.includes('login-')) {
        currentRole = screenId.split('-')[1];
        document.getElementById('login-title').textContent = 'LOGIN';
        document.querySelector('.login-form p').textContent = 
            currentRole === 'student' ? 'Student Portal' : 'Teacher Portal';
    }
    
    // Init screen specific logic
    if (screenId === 'qr-generator') initQRGenerator();
    if (screenId === 'qr-scanner') initQRScanner();
    if (screenId === 'attendance-report') loadAttendanceReport();
}

// Login handler
document.getElementById('login-form').addEventListener('submit', function(e) {
    e.preventDefault();
    
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    
    if (!email || !password) {
        alert('Please fill all fields');
        return;
    }
    
    // Demo login (password: 123456)
    if (password === '123456') {
        currentUser = { email, role: currentRole };
        localStorage.setItem('user', JSON.stringify(currentUser));
        
        showScreen(currentRole === 'teacher' ? 'teacher-dashboard' : 'student-dashboard');
    } else {
        alert('Invalid password. Try: 123456');
    }
});

// Logout
function logout() {
    currentUser = null;
    localStorage.removeItem('user');
    showScreen('welcome');
}

// QR Generator
function initQRGenerator() {
    generateQR();
    startTimer();
}

function generateQR() {
    const canvas = document.getElementById('qr-canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = 300;
    canvas.height = 300;
    
    const qrData = `attendance_${Date.now()}`;
    const size = 250;
    const cellSize = size / 21;
    
    // Simple QR pattern (demo)
    ctx.fillStyle = '#4F46E5';
    ctx.fillRect(0, 0, size, size);
    
    ctx.fillStyle = 'white';
    // Finder patterns
    ctx.fillRect(10, 10, 70, 70);
    ctx.fillRect(220, 10, 70, 70);
    ctx.fillRect(10, 220, 70, 70);
    
    ctx.fillStyle = '#4F46E5';
    ctx.fillRect(20, 20, 50, 50);
    ctx.fillRect(230, 20, 50, 50);
    ctx.fillRect(20, 230, 50, 50);
}

function startTimer() {
    let timeLeft = 60;
    const timerEl = document.getElementById('timer');
    
    qrTimer = setInterval(() => {
        timeLeft--;
        timerEl.textContent = timeLeft;
        
        if (timeLeft <= 0) {
            clearInterval(qrTimer);
            generateQR();
            startTimer();
        }
    }, 1000);
}

function refreshQR() {
    clearInterval(qrTimer);
    generateQR();
    startTimer();
}

// QR Scanner
function initQRScanner() {
    const video = document.getElementById('video');
    
    navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' }
    }).then(stream => {
        videoStream = stream;
        video.srcObject = stream;
        video.play();
        startScanning();
    }).catch(err => {
        alert('Camera access denied');
    });
}

function startScanning() {
    const video = document.getElementById('video');
    const canvas = document.getElementById('canvas');
    const ctx = canvas.getContext('2d');
    
    function scan() {
        if (video.readyState === video.HAVE_ENOUGH_DATA) {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            ctx.drawImage(video, 0, 0);
            
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const code = jsQR(imageData.data, imageData.width, imageData.height);
            
            if (code) {
                if (code.data.includes('attendance_')) {
                    stopScanning();
                    showScreen('success-screen');
                    setSuccessInfo();
                } else {
                    showScreen('error-screen');
                    document.getElementById('error-message').textContent = 'Invalid QR Code';
                }
                return;
            }
        }
        requestAnimationFrame(scan);
    }
    scan();
}

function stopScanning() {
    if (videoStream) {
        videoStream.getTracks().forEach(track => track.stop());
    }
}

function setSuccessInfo() {
    const now = new Date();
    document.getElementById('success-date').textContent = now.toLocaleDateString();
    document.getElementById('success-time').textContent = now.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
}

// Attendance Report
function loadAttendanceReport() {
    const demoData = [
        {name: 'John Doe', roll: 'S001', date: '2024-12-15', time: '09:30', status: 'Present'},
        {name: 'Jane Smith', roll: 'S002', date: '2024-12-15', time: '09:32', status: 'Present'},
        {name: 'Bob Wilson', roll: 'S003', date: '2024-12-15', time: '', status: 'Absent'},
        {name: 'Alice Brown', roll: 'S004', date: '2024-12-15', time: '09:28', status: 'Present'},
    ];
    
    const tbody = document.getElementById('table-body');
    tbody.innerHTML = demoData.map(row => `
        <tr>
            <td>${row.name}</td>
            <td>${row.roll}</td>
            <td>${row.date}</td>
            <td>${row.time || '-'}</td>
            <td class="status-${row.status.toLowerCase()}">${row.status}</td>
        </tr>
    `).join('');
}

// Navigation helpers
function goBack() {
    if (currentUser?.role === 'teacher') {
        showScreen('teacher-dashboard');
    } else {
        showScreen('student-dashboard');
    }
}

// Search functionality
document.getElementById('search-input').addEventListener('input', function() {
    const searchTerm = this.value.toLowerCase();
    const rows = document.querySelectorAll('#table-body tr');
    
    rows.forEach(row => {
        const text = row.textContent.toLowerCase();
        row.style.display = text.includes(searchTerm) ? '' : 'none';
    });
});

// Init app
document.addEventListener('DOMContentLoaded', function() {
    // Check for saved user
    const savedUser = localStorage.getItem('user');
    if (savedUser) {
        currentUser = JSON.parse(savedUser);
        showScreen(currentUser.role === 'teacher' ? 'teacher-dashboard' : 'student-dashboard');
    } else {
        showScreen('welcome-screen');
    }
    
    // Prevent zoom on iOS
    document.addEventListener('gesturestart', function(e) {
        e.preventDefault();
    });
});