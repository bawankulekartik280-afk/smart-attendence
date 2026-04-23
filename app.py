from flask import Flask, render_template, request, jsonify
import sqlite3
from datetime import datetime
import qrcode
from io import BytesIO
import base64

app = Flask(__name__)

# Init database
def init_db():
    conn = sqlite3.connect('attendance.db')
    c = conn.cursor()
    c.execute('''CREATE TABLE IF NOT EXISTS attendance (
        id INTEGER PRIMARY KEY,
        roll_no TEXT,
        name TEXT,
        date TEXT,
        time TEXT,
        status TEXT,
        qr_token TEXT
    )''')
    conn.commit()
    conn.close()

@app.route('/')
def index():
    return render_template('report.html')

@app.route('/api/mark_attendance', methods=['POST'])
def mark_attendance():
    data = request.json
    roll_no = data['roll_no']
    qr_token = data['qr_token']
    
    conn = sqlite3.connect('attendance.db')
    c = conn.cursor()
    
    # Check if already marked today
    today = datetime.now().strftime('%Y-%m-%d')
    c.execute("SELECT * FROM attendance WHERE roll_no=? AND date=?", (roll_no, today))
    if c.fetchone():
        conn.close()
        return jsonify({'success': False, 'message': 'Already marked today'})
    
    # Mark attendance
    time_now = datetime.now().strftime('%H:%M')
    c.execute("INSERT INTO attendance (roll_no, name, date, time, status, qr_token) VALUES (?, ?, ?, ?, 'Present', ?)",
              (roll_no, f"Student {roll_no}", today, time_now, qr_token))
    conn.commit()
    conn.close()
    
    return jsonify({'success': True})

@app.route('/api/generate_qr')
def generate_qr():
    token = f"attendance_{int(datetime.now().timestamp())}"
    qr = qrcode.QRCode(version=1, box_size=10, border=5)
    qr.add_data(token)
    qr.make(fit=True)
    
    img = qr.make_image(fill_color="black", back_color="white")
    buffer = BytesIO()
    img.save(buffer, 'PNG')
    img_str = base64.b64encode(buffer.getvalue()).decode()
    
    return jsonify({'token': token, 'qr_image': f'data:image/png;base64,{img_str}'})

@app.route('/api/get_report')
def get_report():
    conn = sqlite3.connect('attendance.db')
    c = conn.cursor()
    c.execute("SELECT * FROM attendance ORDER BY date DESC, time DESC LIMIT 50")
    rows = c.fetchall()
    conn.close()
    
    report = []
    for row in rows:
        report.append({
            'name': row[2],
            'roll_no': row[1],
            'date': row[3],
            'time': row[4],
            'status': row[5]
        })
    
    return jsonify(report)

if __name__ == '__main__':
    init_db()
    app.run(debug=True, port=5000)