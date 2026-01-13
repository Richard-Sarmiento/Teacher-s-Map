const roomGrid = document.getElementById("roomGrid");
const modal = document.getElementById("modal");
const teacherProfilesContainer = document.getElementById("teacherProfiles");
const sidebar = document.getElementById("sidebar");
const sidebarToggle = document.getElementById("sidebarToggle");

let currentRoom = null;
let roomsData = {};

sidebarToggle.onclick = () => sidebar.classList.toggle("minimized");

// Gagawa ng 16 Rooms at ikokonekta sa Firebase
for (let i = 1; i <= 16; i++) {
  const div = document.createElement("div");
  div.className = "room available";
  div.dataset.room = i;
  div.onclick = () => openRoom(i);
  div.innerHTML = `<span class="status-badge">CONNECTING...</span><br><strong>Room ${i}</strong>`;
  roomGrid.appendChild(div);

  // Mag-check kung ready na ang Firebase bago kumuha ng data
  const checkFirebase = setInterval(() => {
    if (window.fb && window.fb.db) {
      clearInterval(checkFirebase);
      window.fb.onValue(window.fb.ref(window.fb.db, 'rooms/room' + i), (snapshot) => {
        roomsData[i] = snapshot.val() || { schedules: [] };
        updateRoomDisplay(i);
        updateTeacherProfiles();
        if (currentRoom === i) renderScheduleList();
      });
    }
  }, 500);
}

function openRoom(room) {
  currentRoom = room;
  document.getElementById("roomTitle").innerText = `Room ${room} Configuration`;
  modal.style.display = "block";
  renderScheduleList();
}

function closeModal() { modal.style.display = "none"; }

function saveSchedule() {
  const teacher = document.getElementById("teacher").value.trim();
  const subject = document.getElementById("subject").value.trim();
  const start = document.getElementById("startTime").value;
  const end = document.getElementById("endTime").value;
  const daySelect = document.getElementById("day");
  const selectedDays = Array.from(daySelect.selectedOptions).map(o => o.value);

  if (!teacher || !subject || !start || !end || selectedDays.length === 0) {
    alert("Please complete the form.");
    return;
  }

  const data = roomsData[currentRoom];
  selectedDays.forEach(day => {
    data.schedules.push({ teacher, subject, day, start, end, absent: false });
  });

  window.fb.set(window.fb.ref(window.fb.db, 'rooms/room' + currentRoom), data);
}

function updateRoomDisplay(room) {
  const div = document.querySelector(`[data-room="${room}"]`);
  const data = roomsData[room];
  const now = new Date();
  const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const currentDay = days[now.getDay()];

  let active = data.schedules.find(s => s.day === currentDay && currentTime >= s.start && currentTime <= s.end);

  if (active) {
    div.className = active.absent ? "room absent-occupied" : "room occupied";
    div.innerHTML = `<span class="status-badge">${active.absent ? 'ABSENT' : 'OCCUPIED'}</span><br><strong>Room ${room}</strong><br><small>${active.teacher}</small>`;
  } else {
    div.className = "room available";
    div.innerHTML = `<span class="status-badge">AVAILABLE</span><br><strong>Room ${room}</strong>`;
  }
}

function updateTeacherProfiles() {
  teacherProfilesContainer.innerHTML = "";
  const teachers = {};
  Object.keys(roomsData).forEach(roomNum => {
    roomsData[roomNum].schedules.forEach(s => {
      if (!teachers[s.teacher]) teachers[s.teacher] = [];
      teachers[s.teacher].push(s);
    });
  });

  Object.keys(teachers).forEach(name => {
    const card = document.createElement("div");
    card.className = "teacher-profile-card";
    card.innerHTML = `<div class="name-text">${name}</div>`;
    teacherProfilesContainer.appendChild(card);
  });
}

function toggleAbsent() {
  const data = roomsData[currentRoom];
  const now = new Date();
  const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const currentDay = days[now.getDay()];

  data.schedules.forEach(s => {
    if (s.day === currentDay && currentTime >= s.start && currentTime <= s.end) {
      s.absent = !s.absent;
    }
  });
  window.fb.set(window.fb.ref(window.fb.db, 'rooms/room' + currentRoom), data);
}

function renderScheduleList() {
  const data = roomsData[currentRoom];
  const list = document.getElementById("scheduleList");
  list.innerHTML = "";
  data.schedules.forEach((s, i) => {
    const div = document.createElement("div");
    div.className = "schedule-item";
    div.innerHTML = `${s.teacher} - ${s.subject} (${s.day}) <button onclick="deleteSchedule(${i})">Remove</button>`;
    list.appendChild(div);
  });
}

function deleteSchedule(index) {
  const data = roomsData[currentRoom];
  data.schedules.splice(index, 1);
  window.fb.set(window.fb.ref(window.fb.db, 'rooms/room' + currentRoom), data);
}
