const goalForm = document.getElementById("goalForm");
const goalList = document.getElementById("goalList");
const search = document.getElementById("search");
const filterCategory = document.getElementById("filterCategory");
const sortBy = document.getElementById("sortBy");

let goals = JSON.parse(localStorage.getItem("goals") || "[]");

goals.forEach(g => {
  if (!Array.isArray(g.logs)) g.logs = [];
});

function saveGoals() {
  localStorage.setItem("goals", JSON.stringify(goals));
}

function daysLeft(deadline) {
  return Math.ceil((new Date(deadline) - new Date()) / (1000 * 60 * 60 * 24));
}

function calculateProgress(goal) {
  const start = new Date(goal.startDate);
  const end = new Date(goal.timeBound);
  const totalDays = Math.max(1, Math.ceil((end - start) / (1000 * 60 * 60 * 24)));
  const loggedDays = goal.logs.length;
  return Math.min(100, Math.round((loggedDays / totalDays) * 100));
}

goalForm.addEventListener("submit", e => {
  e.preventDefault();
  const goal = {
    specific: specific.value.trim(),
    measurable: measurable.value.trim(),
    achievable: achievable.value.trim(),
    startDate: startDate.value,
    timeBound: timeBound.value,
    category: category.value,
    logs: [] 
  };
  goals.push(goal);
  saveGoals();
  goalForm.reset();
  renderGoals();
});

window.logToday = function(index) {
  const today = new Date().toISOString().split("T")[0];
  if (!goals[index].logs.includes(today)) {
    goals[index].logs.push(today);
    saveGoals();
    renderGoals();
  } else {
    alert("You already logged today!");
  }
};

window.deleteGoal = function(index) {
  if (confirm("Delete this goal?")) {
    goals.splice(index, 1);
    saveGoals();
    renderGoals();
  }
};

function renderGoals() {
  goalList.innerHTML = "";
  let filtered = [...goals];

  if (filterCategory.value !== "all") {
    filtered = filtered.filter(g => g.category === filterCategory.value);
  }

  if (search.value.trim() !== "") {
    const term = search.value.toLowerCase();
    filtered = filtered.filter(g =>
      g.specific.toLowerCase().includes(term) ||
      g.measurable.toLowerCase().includes(term)
    );
  }

  if (sortBy.value === "progress") {
    filtered.sort((a, b) => calculateProgress(b) - calculateProgress(a));
  } else {
    filtered.sort((a, b) => new Date(a.timeBound) - new Date(b.timeBound));
  }

  filtered.forEach((g, i) => {
    const dLeft = daysLeft(g.timeBound);
    const progress = calculateProgress(g);
    const today = new Date().toISOString().split("T")[0];
    const loggedToday = g.logs.includes(today);

    const li = document.createElement("li");
    li.className = "goal-item";

    if (progress >= 100) {
      li.innerHTML = `
        <div class="goal-completed">
          <strong>${g.specific}</strong>
          <p>🎉 You have successfully completed this goal!</p>
          <div class="actions">
            <button onclick="deleteGoal(${i})">Delete</button>
          </div>
        </div>
      `;
    } else {
      li.innerHTML = `
        <div class="goal-header">
          <strong>${g.specific}</strong>
          <span class="category">${g.category}</span>
        </div>
        <p>📊 ${g.measurable}</p>
        <p>✅ ${g.achievable}</p>
        <p>📅 Start: ${g.startDate}</p>
        <p>⏳ Deadline: ${g.timeBound} (${dLeft >= 0 ? dLeft + " days left" : "Expired"})</p>
        <div class="progress-container">
          Progress: ${progress}%
          <div class="progress-bar">
            <div class="progress-fill" style="width:${progress}%"></div>
          </div>
        </div>
        <div class="actions">
          <button onclick="logToday(${i})" ${loggedToday ? "disabled" : ""}>${loggedToday ? "logged Today" : "log Today"}</button>
          <button onclick="deleteGoal(${i})">Delete</button>
        </div>
      `;
    }

    goalList.appendChild(li);
  });
}

let reminderTime = localStorage.getItem("reminderTime") || null;

if ("Notification" in window) {
  Notification.requestPermission();
}

document.getElementById("saveReminder").addEventListener("click", () => {
  const time = document.getElementById("reminderTime").value;
  if (time) {
    reminderTime = time;
    localStorage.setItem("reminderTime", time);
    alert(`Daily reminder set for ${time}`);
  }
});

function sendNotification(title, message) {
  if ("Notification" in window && Notification.permission === "granted") {
    new Notification(title, { body: message });
  }
}

function checkReminders() {
  if (!reminderTime) return;

  const now = new Date();
  const [remHour, remMinute] = reminderTime.split(":").map(Number);

  if (now.getHours() === remHour && now.getMinutes() === remMinute) {
    let message = "";

    goals.forEach(goal => {
      const deadline = new Date(goal.timeBound);
      const today = new Date();
      const daysLeft = Math.ceil((deadline - today) / (1000 * 60 * 60 * 24));
      
      if (goal.progress < 100 && daysLeft <= 3) {
        message += `⚠️ "${goal.specific}" is due in ${daysLeft} days!\n`;
      }
    });

    if (message) {
      sendNotification("SMART Goal Reminder", message);
    }
  }
}
setInterval(checkReminders, 60000);


search.addEventListener("input", renderGoals);
filterCategory.addEventListener("change", renderGoals);
sortBy.addEventListener("change", renderGoals);

renderGoals();
