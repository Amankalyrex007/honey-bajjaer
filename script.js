// --- LocalStorage Keys ---
const KEYS = {
    ROOMS: 'hms_rooms',
    STUDENTS: 'hms_students',
    FEES: 'hms_fees',
    COMPLAINTS: 'hms_complaints',
    THEME: 'hms_theme'
};

// --- Initial Data Seed (If empty) ---
const seedData = {
    [KEYS.ROOMS]: [
        { id: 'R101', roomNumber: '101', type: 'Single', capacity: 1, occupied: 0 },
        { id: 'R102', roomNumber: '102', type: 'Double', capacity: 2, occupied: 0 },
        { id: 'R103', roomNumber: '103', type: 'Shared', capacity: 4, occupied: 0 }
    ],
    [KEYS.STUDENTS]: [],
    [KEYS.FEES]: [],
    [KEYS.COMPLAINTS]: []
};

// --- State Variables ---
let currentTheme = localStorage.getItem(KEYS.THEME) || 'light';
let editingId = null; 

// --- Core Functions ---
const getData = (key) => JSON.parse(localStorage.getItem(key)) || seedData[key] || [];
const saveData = (key, data) => localStorage.setItem(key, JSON.stringify(data));
const generateId = () => '_' + Math.random().toString(36).substr(2, 9);

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    initNavigation();
    initModals();
    refreshAllData();

    // Export Data Binding
    document.getElementById('export-btn').addEventListener('click', exportData);
});

// --- Theme Management ---
function initTheme() {
    if (currentTheme === 'dark') document.body.setAttribute('data-theme', 'dark');
    document.getElementById('theme-toggle').addEventListener('click', () => {
        currentTheme = currentTheme === 'light' ? 'dark' : 'light';
        if (currentTheme === 'dark') {
            document.body.setAttribute('data-theme', 'dark');
        } else {
            document.body.removeAttribute('data-theme');
        }
        localStorage.setItem(KEYS.THEME, currentTheme);
    });
}

// --- Navigation Management ---
function initNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    const sections = document.querySelectorAll('.content-section');
    const pageTitle = document.getElementById('page-title');

    navItems.forEach(item => {
        item.addEventListener('click', () => {
            // Remove active from all
            navItems.forEach(n => n.classList.remove('active'));
            sections.forEach(s => s.classList.remove('active'));
            
            // Add active to clicked
            item.classList.add('active');
            const targetId = item.getAttribute('data-target');
            document.getElementById(targetId).classList.add('active');
            
            // Update Title
            pageTitle.innerText = item.textContent.trim();
        });
    });
}

// --- Dashboard Logic ---
function updateDashboard() {
    const students = getData(KEYS.STUDENTS);
    const rooms = getData(KEYS.ROOMS);

    const totalStudents = students.length;
    const totalRooms = rooms.length;
    const occupiedRooms = rooms.filter(r => r.occupied > 0).length;
    const vacantRooms = totalRooms - occupiedRooms;

    document.getElementById('stat-total-students').innerText = totalStudents;
    document.getElementById('stat-total-rooms').innerText = totalRooms;
    document.getElementById('stat-occupied-rooms').innerText = occupiedRooms;
    document.getElementById('stat-vacant-rooms').innerText = vacantRooms;
}

// --- Modal Management ---
function initModals() {
    const modals = {
        'student': document.getElementById('student-modal'),
        'room': document.getElementById('room-modal'),
        'fee': document.getElementById('fee-modal'),
        'complaint': document.getElementById('complaint-modal')
    };

    // Open Actions
    document.getElementById('add-student-btn').addEventListener('click', () => openModal('student'));
    document.getElementById('add-room-btn').addEventListener('click', () => openModal('room'));
    document.getElementById('add-fee-btn').addEventListener('click', () => openModal('fee'));
    document.getElementById('add-complaint-btn').addEventListener('click', () => openModal('complaint'));

    // Close Actions
    document.querySelectorAll('.close-modal, .cancel-modal').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const modal = e.target.closest('.modal');
            modal.style.display = 'none';
        });
    });

    // Outside Click Close
    window.addEventListener('click', (e) => {
        if (e.target.classList.contains('modal')) {
            e.target.style.display = 'none';
        }
    });

    // Form Submits
    document.getElementById('student-form').addEventListener('submit', handleStudentSubmit);
    document.getElementById('room-form').addEventListener('submit', handleRoomSubmit);
    document.getElementById('fee-form').addEventListener('submit', handleFeeSubmit);
    document.getElementById('complaint-form').addEventListener('submit', handleComplaintSubmit);
    
    // Search bindings
    document.getElementById('student-search').addEventListener('input', (e) => renderStudents(e.target.value));
    document.getElementById('room-search').addEventListener('input', (e) => renderRooms(e.target.value));
}

function openModal(type, isEdit = false) {
    editingId = null;
    const modal = document.getElementById(`${type}-modal`);
    document.getElementById(`${type}-form`).reset();
    document.getElementById(`${type}-id`).value = '';
    
    // Set dynamic dropdowns
    if (type === 'student') populateRoomDropdown();
    if (type === 'fee' || type === 'complaint') populateStudentDropdown(type);
    
    document.getElementById(`${type}-modal-title`).innerText = isEdit ? `Edit ${type.charAt(0).toUpperCase() + type.slice(1)}` : `Add ${type.charAt(0).toUpperCase() + type.slice(1)}`;
    modal.style.display = 'flex';
}

function closeModal(type) {
    document.getElementById(`${type}-modal`).style.display = 'none';
}

function showToast(message, isError = false) {
    const toast = document.getElementById('toast');
    toast.innerText = message;
    if (isError) toast.classList.add('error');
    else toast.classList.remove('error');
    
    toast.classList.add('show');
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// --- Data Refresh & UI Rendering ---
function refreshAllData() {
    // Sync Room Occupancy based on Students
    syncRoomOccupancy();
    updateDashboard();
    renderStudents();
    renderRooms();
    renderFees();
    renderComplaints();
}

function syncRoomOccupancy() {
    const rooms = getData(KEYS.ROOMS);
    const students = getData(KEYS.STUDENTS);
    
    rooms.forEach(room => {
        room.occupied = students.filter(s => s.roomId === room.id).length;
    });
    saveData(KEYS.ROOMS, rooms);
}

// --- Student Module ---
function renderStudents(filter = "") {
    const students = getData(KEYS.STUDENTS);
    const rooms = getData(KEYS.ROOMS);
    const tbody = document.getElementById('students-table-body');
    tbody.innerHTML = '';

    const filtered = students.filter(s => s.name.toLowerCase().includes(filter.toLowerCase()) || s.course.toLowerCase().includes(filter.toLowerCase()));

    filtered.forEach((student, index) => {
        const room = rooms.find(r => r.id === student.roomId);
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>STU-${(index + 1).toString().padStart(3, '0')}</td>
            <td><strong>${student.name}</strong></td>
            <td>${student.phone}</td>
            <td><span class="badge badge-info">${student.course}</span></td>
            <td>${room ? room.roomNumber : 'N/A'}</td>
            <td class="action-cell">
                <button class="btn btn-icon btn-sm" onclick="editStudent('${student.id}')"><i class="fa-solid fa-edit"></i></button>
                <button class="btn btn-icon btn-sm btn-danger" onclick="deleteStudent('${student.id}')"><i class="fa-solid fa-trash"></i></button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function populateRoomDropdown() {
    const select = document.getElementById('student-room');
    const rooms = getData(KEYS.ROOMS);
    select.innerHTML = '<option value="">Select Room</option>';
    
    rooms.forEach(room => {
        if (room.occupied < room.capacity) {
            select.innerHTML += `<option value="${room.id}">Room ${room.roomNumber} (${room.type} - ${room.capacity - room.occupied} left)</option>`;
        }
    });
}

function handleStudentSubmit(e) {
    e.preventDefault();
    const id = document.getElementById('student-id').value || generateId();
    const name = document.getElementById('student-name').value;
    const phone = document.getElementById('student-phone').value;
    const course = document.getElementById('student-course').value;
    const roomId = document.getElementById('student-room').value;

    const students = getData(KEYS.STUDENTS);
    const studentData = { id, name, phone, course, roomId };

    if (document.getElementById('student-id').value) {
        // Edit
        const idx = students.findIndex(s => s.id === id);
        students[idx] = studentData;
        showToast("Student updated successfully.");
    } else {
        // Add
        students.push(studentData);
        showToast("Student added successfully.");
    }

    saveData(KEYS.STUDENTS, students);
    refreshAllData();
    closeModal('student');
}

window.editStudent = (id) => {
    const students = getData(KEYS.STUDENTS);
    const student = students.find(s => s.id === id);
    if (!student) return;

    openModal('student', true);
    document.getElementById('student-id').value = student.id;
    document.getElementById('student-name').value = student.name;
    document.getElementById('student-phone').value = student.phone;
    document.getElementById('student-course').value = student.course;
    
    // Add the student's current room to the dropdown if it's full for others
    const select = document.getElementById('student-room');
    const rooms = getData(KEYS.ROOMS);
    const room = rooms.find(r => r.id === student.roomId);
    if(room && room.occupied >= room.capacity){
        select.innerHTML += `<option value="${room.id}">Room ${room.roomNumber} (Current)</option>`;
    }
    
    document.getElementById('student-room').value = student.roomId;
}

window.deleteStudent = (id) => {
    if (confirm("Are you sure you want to delete this student?")) {
        let students = getData(KEYS.STUDENTS);
        students = students.filter(s => s.id !== id);
        saveData(KEYS.STUDENTS, students);
        
        // Cascade delete fees/complaints (optional but good practice)
        let fees = getData(KEYS.FEES).filter(f => f.studentId !== id);
        saveData(KEYS.FEES, fees);
        
        refreshAllData();
        showToast("Student deleted.");
    }
}

// --- Room Module ---
function renderRooms(filter = "") {
    const rooms = getData(KEYS.ROOMS);
    const tbody = document.getElementById('rooms-table-body');
    tbody.innerHTML = '';

    const filtered = rooms.filter(r => r.roomNumber.includes(filter));

    filtered.forEach(room => {
        const isFull = room.occupied >= room.capacity;
        const statusClass = isFull ? 'badge-danger' : 'badge-success';
        const statusText = isFull ? 'Full' : 'Available';
        
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${room.roomNumber}</strong></td>
            <td>${room.type}</td>
            <td>${room.capacity} Beds</td>
            <td>${room.occupied} / ${room.capacity}</td>
            <td><span class="badge ${statusClass}">${statusText}</span></td>
            <td class="action-cell">
                <button class="btn btn-icon btn-sm btn-danger" onclick="deleteRoom('${room.id}')"><i class="fa-solid fa-trash"></i></button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function handleRoomSubmit(e) {
    e.preventDefault();
    const id = document.getElementById('room-id').value || generateId();
    const roomNumber = document.getElementById('room-number').value;
    const type = document.getElementById('room-type').value;
    const capacity = parseInt(document.getElementById('room-capacity').value);

    const rooms = getData(KEYS.ROOMS);

    // Check if room exists
    if(!document.getElementById('room-id').value && rooms.find(r => r.roomNumber === roomNumber)){
        showToast("Room number already exists!", true);
        return;
    }

    const roomData = { id, roomNumber, type, capacity, occupied: 0 };
    rooms.push(roomData);
    saveData(KEYS.ROOMS, rooms);

    showToast("Room added successfully.");
    refreshAllData();
    closeModal('room');
}

window.deleteRoom = (id) => {
    const rooms = getData(KEYS.ROOMS);
    const room = rooms.find(r => r.id === id);
    if(room.occupied > 0) {
        showToast("Cannot delete an occupied room!", true);
        return;
    }
    
    if (confirm("Delete this room?")) {
        let newRooms = rooms.filter(r => r.id !== id);
        saveData(KEYS.ROOMS, newRooms);
        refreshAllData();
        showToast("Room deleted.");
    }
}

// --- Fees Module ---
function renderFees() {
    const fees = getData(KEYS.FEES);
    const students = getData(KEYS.STUDENTS);
    const tbody = document.getElementById('fees-table-body');
    tbody.innerHTML = '';

    fees.forEach(fee => {
        const student = students.find(s => s.id === fee.studentId);
        const statusClass = fee.status === 'Paid' ? 'badge-success' : 'badge-warning';
        
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>#${fee.id.substring(1, 6).toUpperCase()}</td>
            <td><strong>${student ? student.name : 'Unknown'}</strong></td>
            <td>$${fee.amount}</td>
            <td><span class="badge ${statusClass}">${fee.status}</span></td>
            <td>${new Date(fee.date).toLocaleDateString()}</td>
            <td class="action-cell">
                <button class="btn btn-icon btn-sm" onclick="toggleFeeStatus('${fee.id}')"><i class="fa-solid fa-sync"></i></button>
                <button class="btn btn-icon btn-sm btn-danger" onclick="deleteFee('${fee.id}')"><i class="fa-solid fa-trash"></i></button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function populateStudentDropdown(type) {
    const select = document.getElementById(`${type}-student`);
    const students = getData(KEYS.STUDENTS);
    select.innerHTML = '<option value="">Select Student</option>';
    
    students.forEach(student => {
        select.innerHTML += `<option value="${student.id}">${student.name} (${student.phone})</option>`;
    });
}

function handleFeeSubmit(e) {
    e.preventDefault();
    const id = generateId();
    const studentId = document.getElementById('fee-student').value;
    const amount = document.getElementById('fee-amount').value;
    const status = document.getElementById('fee-status').value;
    const date = document.getElementById('fee-date').value;

    const fees = getData(KEYS.FEES);
    fees.push({ id, studentId, amount, status, date });
    saveData(KEYS.FEES, fees);

    showToast("Fee recorded successfully.");
    refreshAllData();
    closeModal('fee');
}

window.toggleFeeStatus = (id) => {
    const fees = getData(KEYS.FEES);
    const fee = fees.find(f => f.id === id);
    if(fee) {
        fee.status = fee.status === 'Paid' ? 'Unpaid' : 'Paid';
        saveData(KEYS.FEES, fees);
        renderFees();
        showToast("Fee status updated.");
    }
}

window.deleteFee = (id) => {
    if (confirm("Delete this fee record?")) {
        let fees = getData(KEYS.FEES);
        fees = fees.filter(f => f.id !== id);
        saveData(KEYS.FEES, fees);
        renderFees();
        showToast("Fee deleted.");
    }
}

// --- Complaints Module ---
function renderComplaints() {
    const complaints = getData(KEYS.COMPLAINTS);
    const tbody = document.getElementById('complaints-table-body');
    tbody.innerHTML = '';

    complaints.forEach(comp => {
        const student = getData(KEYS.STUDENTS).find(s => s.id === comp.studentId);
        const statusClass = comp.status === 'Resolved' ? 'badge-success' : 'badge-danger';
        
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>#${comp.id.substring(1, 6).toUpperCase()}</td>
            <td><strong>${student ? student.name : 'Unknown'}</strong></td>
            <td style="max-width: 250px; text-overflow: ellipsis; overflow: hidden; white-space: nowrap;" title="${comp.issue}">${comp.issue}</td>
            <td><span class="badge ${statusClass}">${comp.status}</span></td>
            <td>${new Date(comp.date).toLocaleDateString()}</td>
            <td class="action-cell">
                ${comp.status === 'Open' ? `<button class="btn btn-sm btn-outline" onclick="resolveComplaint('${comp.id}')"><i class="fa-solid fa-check"></i> Resolve</button>` : ''}
                <button class="btn btn-icon btn-sm btn-danger" onclick="deleteComplaint('${comp.id}')"><i class="fa-solid fa-trash"></i></button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function handleComplaintSubmit(e) {
    e.preventDefault();
    const id = generateId();
    const studentId = document.getElementById('complaint-student').value;
    const issue = document.getElementById('complaint-issue').value;
    const date = document.getElementById('complaint-date').value;

    const complaints = getData(KEYS.COMPLAINTS);
    complaints.push({ id, studentId, issue, status: 'Open', date });
    saveData(KEYS.COMPLAINTS, complaints);

    showToast("Complaint added.");
    refreshAllData();
    closeModal('complaint');
}

window.resolveComplaint = (id) => {
    const complaints = getData(KEYS.COMPLAINTS);
    const comp = complaints.find(c => c.id === id);
    if(comp) {
        comp.status = 'Resolved';
        saveData(KEYS.COMPLAINTS, complaints);
        renderComplaints();
        showToast("Complaint marked as resolved.");
    }
}

window.deleteComplaint = (id) => {
    if (confirm("Delete this complaint?")) {
        let complaints = getData(KEYS.COMPLAINTS);
        complaints = complaints.filter(c => c.id !== id);
        saveData(KEYS.COMPLAINTS, complaints);
        renderComplaints();
        showToast("Complaint deleted.");
    }
}

// --- Export Data ---
function exportData() {
    const data = {
        rooms: getData(KEYS.ROOMS),
        students: getData(KEYS.STUDENTS),
        fees: getData(KEYS.FEES),
        complaints: getData(KEYS.COMPLAINTS)
    };
    
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(data, null, 2));
    const dlAnchorElem = document.createElement('a');
    dlAnchorElem.setAttribute("href", dataStr);
    dlAnchorElem.setAttribute("download", "hms_backup.json");
    document.body.appendChild(dlAnchorElem);
    dlAnchorElem.click();
    dlAnchorElem.remove();
    showToast("Data exported successfully.");
}
