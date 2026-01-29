/* ========================================
   MENTAL LOAD KILLER V2
   Day-Based Architecture with Compassionate Logic
   ======================================== */

/* ========================================
   CORE DATA STRUCTURE
   ======================================== */

// ONE OBJECT PER DAY - The Single Source of Truth
const dayData = {
  // Format: 'YYYY-MM-DD': { ... }
};

// Current task being added
let currentCategory = null;
let currentBrainItemId = null;

/* ========================================
   ENERGY-BASED SUCCESS LOGIC
   ======================================== */

const ENERGY_PRESETS = {
  high: {
    expected: { studies: 2, languages: 1, training: 1 },
    strongThreshold: 80, // 80-100% completion
    normalThreshold: 65  // 65-80% completion
  },
  medium: {
    expected: { studies: 1, languages: 1, training: 0 },
    strongThreshold: 65, // 65-80% completion
    normalThreshold: 40  // 40-65% completion
  },
  low: {
    expected: { studies: 0, languages: 0, training: 0 }, // ANY 1 thing
    strongThreshold: null, // Impossible by design
    normalThreshold: 40  // 40%+ = normal
  }
};

/* ========================================
   DATE HELPERS
   ======================================== */

function getToday() {
  const now = new Date();
  return formatDate(now);
}

function formatDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getReadableDate(dateStr) {
  const date = new Date(dateStr + 'T00:00:00');
  const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
  return date.toLocaleDateString('en-US', options);
}

function getDayOfWeek(dateStr) {
  const date = new Date(dateStr + 'T00:00:00');
  return date.getDay(); // 0 = Sunday, 6 = Saturday
}

/* ========================================
   DAY INITIALIZATION
   ======================================== */

function initDay(dateStr) {
  if (!dayData[dateStr]) {
    dayData[dateStr] = {
      energy: 'medium',
      restDay: false,
      tasks: {
        // Studies subcategories
        lessons: [],
        homework: [],
        revision: [],
        // Language subcategories
        korean: [],
        greek: [],
        hebrew: [],
        german: [],
        // Training
        training: []
      },
      brainVomit: [],
      reflection: {
        proud: '',
        release: ''
      },
      resultLabel: 'gentle' // gentle, normal, strong, rest
    };
  }
  return dayData[dateStr];
}

/* ========================================
   CALCULATE DAY RESULT
   ======================================== */

function calculateDayResult(dateStr) {
  const day = dayData[dateStr];
  if (!day) return 'gentle';
  
  // Rest day is always valid
  if (day.restDay) {
    day.resultLabel = 'rest';
    return 'rest';
  }
  
  // Count completed tasks across all categories
  const allCategories = ['lessons', 'homework', 'revision', 'korean', 'greek', 'hebrew', 'german', 'training'];
  
  let totalCompleted = 0;
  let totalTasks = 0;
  
  allCategories.forEach(cat => {
    if (day.tasks[cat]) {
      const completed = day.tasks[cat].filter(t => t.done).length;
      totalCompleted += completed;
      totalTasks += day.tasks[cat].length;
    }
  });
  
  // MINIMUM VIABLE DAY: At least 1 task completed
  if (totalCompleted === 0) {
    day.resultLabel = 'gentle';
    return 'gentle';
  }
  
  // Calculate completion percentage
  const completionPercent = totalTasks > 0 ? (totalCompleted / totalTasks) * 100 : 0;
  
  // Get energy preset
  const preset = ENERGY_PRESETS[day.energy] || ENERGY_PRESETS.medium;
  
  // Low energy: Strong is impossible, 40%+ = normal
  if (day.energy === 'low') {
    if (completionPercent >= preset.normalThreshold) {
      day.resultLabel = 'normal';
      return 'normal';
    } else {
      day.resultLabel = 'gentle';
      return 'gentle';
    }
  }
  
  // Medium/High energy logic
  if (preset.strongThreshold && completionPercent >= preset.strongThreshold) {
    day.resultLabel = 'strong';
    return 'strong';
  } else if (completionPercent >= preset.normalThreshold) {
    day.resultLabel = 'normal';
    return 'normal';
  } else {
    day.resultLabel = 'gentle';
    return 'gentle';
  }
}

/* ========================================
   PAGE NAVIGATION
   ======================================== */

function showPage(pageId) {
  document.querySelectorAll('.page').forEach(page => {
    page.classList.remove('active');
  });
  
  const targetPage = document.getElementById(pageId);
  if (targetPage) {
    targetPage.classList.add('active');
  }
  
  document.querySelectorAll('.nav-item').forEach(item => {
    item.classList.remove('active');
  });
  
  const navMap = {
    'today-page': 'nav-today',
    'brain-page': 'nav-brain',
    'calendar-page': 'nav-calendar',
    'parking-page': 'nav-parking'
  };
  
  const activeNav = document.getElementById(navMap[pageId]);
  if (activeNav) {
    activeNav.classList.add('active');
  }
  
  window.scrollTo({ top: 0, behavior: 'smooth' });
  
  // Update page content
  if (pageId === 'today-page') {
    renderToday();
  } else if (pageId === 'brain-page') {
    renderBrainVomit();
  } else if (pageId === 'calendar-page') {
    renderCalendar();
  } else if (pageId === 'parking-page') {
    renderParkingLot();
  }
  
  saveData();
}

/* ========================================
   TODAY PAGE
   ======================================== */

function renderToday() {
  const today = getToday();
  const day = initDay(today);
  
  // Update date
  document.getElementById('today-date').textContent = getReadableDate(today);
  
  // Update energy buttons
  document.querySelectorAll('.energy-btn').forEach(btn => {
    btn.classList.remove('active');
    if (btn.dataset.energy === day.energy) {
      btn.classList.add('active');
    }
  });
  
  // Update rest checkbox
  document.getElementById('rest-checkbox').checked = day.restDay;
  
  // Render all task categories with progress bars
  const categories = ['lessons', 'homework', 'revision', 'korean', 'greek', 'hebrew', 'german', 'training'];
  
  categories.forEach(cat => {
    renderTaskList(cat, day.tasks[cat]);
  });
  
  // Update main section counts
  updateSectionCounts(day);
  
  // Update reflection
  document.getElementById('proud-input').value = day.reflection.proud || '';
  document.getElementById('release-input').value = day.reflection.release || '';
  
  // Calculate and display result
  const result = calculateDayResult(today);
  updateDayResultDisplay(result);
  
  saveData();
}

function updateSectionCounts(day) {
  // Studies (lessons + homework + revision)
  const studiesTotal = day.tasks.lessons.length + day.tasks.homework.length + day.tasks.revision.length;
  const studiesCompleted = 
    day.tasks.lessons.filter(t => t.done).length +
    day.tasks.homework.filter(t => t.done).length +
    day.tasks.revision.filter(t => t.done).length;
  document.getElementById('studies-count').textContent = `${studiesCompleted}/${studiesTotal}`;
  
  // Languages (korean + greek + hebrew + german)
  const langTotal = day.tasks.korean.length + day.tasks.greek.length + day.tasks.hebrew.length + day.tasks.german.length;
  const langCompleted = 
    day.tasks.korean.filter(t => t.done).length +
    day.tasks.greek.filter(t => t.done).length +
    day.tasks.hebrew.filter(t => t.done).length +
    day.tasks.german.filter(t => t.done).length;
  document.getElementById('languages-count').textContent = `${langCompleted}/${langTotal}`;
  
  // Training
  const trainingCompleted = day.tasks.training.filter(t => t.done).length;
  document.getElementById('training-count').textContent = `${trainingCompleted}/${day.tasks.training.length}`;
}

function renderTaskList(category, tasks) {
  const listEl = document.getElementById(`${category}-list`);
  const countEl = document.getElementById(`${category}-count`);
  const progressEl = document.getElementById(`${category}-progress`);
  
  if (!listEl) return; // Element doesn't exist
  
  listEl.innerHTML = '';
  
  const completed = tasks.filter(t => t.done).length;
  const percent = tasks.length > 0 ? Math.round((completed / tasks.length) * 100) : 0;
  
  if (countEl) {
    countEl.textContent = `${completed}/${tasks.length}`;
  }
  
  if (progressEl) {
    progressEl.style.width = percent + '%';
    progressEl.textContent = percent + '%';
  }
  
  if (tasks.length === 0) {
    listEl.innerHTML = '<div style="text-align: center; padding: 20px; color: #6B5D51; font-size: 0.9rem;">No tasks yet</div>';
    return;
  }
  
  tasks.forEach((task, index) => {
    const li = document.createElement('div');
    li.className = 'task-item' + (task.done ? ' completed' : '');
    
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = task.done;
    checkbox.addEventListener('change', () => {
      task.done = checkbox.checked;
      renderToday();
    });
    
    const text = document.createElement('div');
    text.className = 'task-text';
    text.textContent = task.text;
    if (task.deadline) {
      const deadlineSpan = document.createElement('span');
      deadlineSpan.style.cssText = 'font-size: 0.8rem; color: #6B5D51; margin-left: 8px;';
      deadlineSpan.textContent = `📅 ${task.deadline}`;
      text.appendChild(deadlineSpan);
    }
    
    li.appendChild(checkbox);
    li.appendChild(text);
    listEl.appendChild(li);
  });
}

function updateDayResultDisplay(result) {
  const el = document.getElementById('day-result');
  el.className = 'day-result ' + result;
  
  const labels = {
    rest: '🌱 Rest Day',
    gentle: '🌱 Gentle Day',
    normal: '🌤 Normal Day',
    strong: '🔥 Strong Day'
  };
  
  el.textContent = labels[result] || labels.gentle;
}

/* ========================================
   ENERGY & REST HANDLERS
   ======================================== */

document.addEventListener('DOMContentLoaded', () => {
  // Energy buttons
  document.querySelectorAll('.energy-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const today = getToday();
      const day = initDay(today);
      day.energy = btn.dataset.energy;
      renderToday();
    });
  });
  
  // Rest checkbox
  const restCheckbox = document.getElementById('rest-checkbox');
  if (restCheckbox) {
    restCheckbox.addEventListener('change', () => {
      const today = getToday();
      const day = initDay(today);
      day.restDay = restCheckbox.checked;
      renderToday();
    });
  }
  
  // Reflection inputs
  document.getElementById('proud-input').addEventListener('input', (e) => {
    const today = getToday();
    const day = initDay(today);
    day.reflection.proud = e.target.value;
    saveData();
  });
  
  document.getElementById('release-input').addEventListener('input', (e) => {
    const today = getToday();
    const day = initDay(today);
    day.reflection.release = e.target.value;
    saveData();
  });
});

/* ========================================
   ADD TASK
   ======================================== */

function openAddTask(category) {
  currentCategory = category;
  document.getElementById('task-title-input').value = '';
  document.getElementById('task-deadline-input').value = '';
  
  // Show content type dropdown only for language categories
  const contentTypeSelect = document.getElementById('content-type-select');
  const languageCategories = ['korean', 'greek', 'hebrew', 'german'];
  
  if (languageCategories.includes(category)) {
    contentTypeSelect.style.display = 'block';
    contentTypeSelect.value = ''; // Reset to default
  } else {
    contentTypeSelect.style.display = 'none';
  }
  
  document.getElementById('add-task-modal').classList.add('active');
}

function addTask() {
  let title = document.getElementById('task-title-input').value.trim();
  const deadline = document.getElementById('task-deadline-input').value;
  const contentType = document.getElementById('content-type-select').value;
  
  if (!title) {
    alert('Please enter a task description');
    return;
  }
  
  // For language categories, prepend content type if selected
  const languageCategories = ['korean', 'greek', 'hebrew', 'german'];
  if (languageCategories.includes(currentCategory) && contentType) {
    title = `${contentType}: ${title}`;
  }
  
  const today = getToday();
  const day = initDay(today);
  
  const task = {
    id: Date.now(),
    text: title,
    deadline: deadline || null,
    done: false,
    createdAt: today
  };
  
  day.tasks[currentCategory].push(task);
  
  closeModal('add-task-modal');
  renderToday();
}

/* ========================================
   BRAIN VOMIT
   ======================================== */

function saveBrainVomit() {
  const text = document.getElementById('brain-input').value.trim();
  if (!text) return;
  
  const today = getToday();
  const day = initDay(today);
  
  const item = {
    id: Date.now(),
    text: text,
    date: today,
    extracted: false
  };
  
  day.brainVomit.push(item);
  
  document.getElementById('brain-input').value = '';
  renderBrainVomit();
  saveData();
}

function renderBrainVomit() {
  const container = document.getElementById('brain-items-container');
  container.innerHTML = '';
  
  // Get all brain vomit items from all days
  const allItems = [];
  Object.keys(dayData).forEach(dateStr => {
    const day = dayData[dateStr];
    day.brainVomit.forEach(item => {
      allItems.push({ ...item, date: dateStr });
    });
  });
  
  // Sort by date (newest first)
  allItems.sort((a, b) => new Date(b.date) - new Date(a.date));
  
  allItems.forEach(item => {
    const div = document.createElement('div');
    div.className = 'brain-item';
    
    const text = document.createElement('div');
    text.className = 'brain-item-text';
    text.textContent = item.text;
    
    const actions = document.createElement('div');
    actions.className = 'brain-item-actions';
    
    if (!item.extracted) {
      const extractBtn = document.createElement('button');
      extractBtn.className = 'extract-btn';
      extractBtn.textContent = '→ Extract Task';
      extractBtn.addEventListener('click', () => openExtractModal(item));
      actions.appendChild(extractBtn);
    } else {
      const extractedLabel = document.createElement('span');
      extractedLabel.style.cssText = 'font-size: 0.85rem; color: #6B5D51; font-weight: 600;';
      extractedLabel.textContent = '✓ Extracted';
      actions.appendChild(extractedLabel);
    }
    
    const dateLabel = document.createElement('span');
    dateLabel.style.cssText = 'font-size: 0.85rem; color: #999; margin-left: auto;';
    dateLabel.textContent = item.date;
    actions.appendChild(dateLabel);
    
    div.appendChild(text);
    div.appendChild(actions);
    container.appendChild(div);
  });
}

function openExtractModal(item) {
  currentBrainItemId = item.id;
  document.getElementById('extract-text').textContent = item.text;
  document.getElementById('extract-category').value = 'studies';
  document.getElementById('extract-deadline').value = '';
  document.getElementById('extract-modal').classList.add('active');
}

function extractTask() {
  const category = document.getElementById('extract-category').value;
  const deadline = document.getElementById('extract-deadline').value;
  
  // Find the brain vomit item
  let brainItem = null;
  let brainDay = null;
  
  Object.keys(dayData).forEach(dateStr => {
    const day = dayData[dateStr];
    const item = day.brainVomit.find(i => i.id === currentBrainItemId);
    if (item) {
      brainItem = item;
      brainDay = day;
    }
  });
  
  if (!brainItem) return;
  
  // Mark as extracted
  brainItem.extracted = true;
  
  // If parking lot, don't add to a specific day
  if (category === 'parking') {
    // Add to a special "parking" structure
    if (!window.parkingLotTasks) {
      window.parkingLotTasks = [];
    }
    window.parkingLotTasks.push({
      id: Date.now(),
      text: brainItem.text,
      deadline: deadline || null,
      done: false,
      source: 'brain'
    });
  } else {
    // Add to today or deadline day
    const targetDate = deadline || getToday();
    const targetDay = initDay(targetDate);
    
    targetDay.tasks[category].push({
      id: Date.now(),
      text: brainItem.text,
      deadline: deadline || null,
      done: false,
      createdAt: getToday()
    });
  }
  
  closeModal('extract-modal');
  renderBrainVomit();
  renderToday();
  saveData();
}

/* ========================================
   CALENDAR & HEATMAP
   ======================================== */

function renderCalendar() {
  const grid = document.getElementById('calendar-grid');
  grid.innerHTML = '';
  
  // Get current month
  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth();
  
  // First day of month
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  
  // Add day labels
  const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  dayLabels.forEach(label => {
    const div = document.createElement('div');
    div.style.cssText = 'text-align: center; font-weight: 600; font-size: 0.75rem; color: #6B5D51;';
    div.textContent = label;
    grid.appendChild(div);
  });
  
  // Add empty cells for offset
  const startDay = firstDay.getDay();
  for (let i = 0; i < startDay; i++) {
    const div = document.createElement('div');
    div.className = 'calendar-day empty';
    grid.appendChild(div);
  }
  
  // Add days
  const todayStr = getToday();
  for (let day = 1; day <= lastDay.getDate(); day++) {
    const dateStr = formatDate(new Date(year, month, day));
    const dayDiv = document.createElement('div');
    dayDiv.className = 'calendar-day';
    
    const dayNum = document.createElement('div');
    dayNum.textContent = day;
    dayDiv.appendChild(dayNum);
    
    // Get day data
    const dayDataObj = dayData[dateStr];
    if (dayDataObj) {
      dayDiv.classList.add(dayDataObj.resultLabel);
    } else {
      dayDiv.classList.add('gentle');
    }
    
    if (dateStr === todayStr) {
      dayDiv.classList.add('today');
    }
    
    dayDiv.addEventListener('click', () => showDayDetail(dateStr));
    grid.appendChild(dayDiv);
  }
  
  // Update weekly summary
  updateWeeklySummary();
  updateMonthlySummary();
}

function updateWeeklySummary() {
  const today = new Date();
  const dayOfWeek = today.getDay();
  const weekDates = [];
  
  // Get this week's dates (Sun-Sat)
  for (let i = 0; i < 7; i++) {
    const date = new Date(today);
    date.setDate(date.getDate() - dayOfWeek + i);
    weekDates.push(formatDate(date));
  }
  
  let showedUp = 0, gentle = 0, normal = 0, strong = 0, rest = 0;
  
  weekDates.forEach(dateStr => {
    const day = dayData[dateStr];
    if (day) {
      // Count as showed up if any task completed or rest day
      const allCategories = ['lessons', 'homework', 'revision', 'korean', 'greek', 'hebrew', 'german', 'training'];
      let totalCompleted = 0;
      
      allCategories.forEach(cat => {
        if (day.tasks[cat]) {
          totalCompleted += day.tasks[cat].filter(t => t.done).length;
        }
      });
      
      if (totalCompleted > 0 || day.restDay) {
        showedUp++;
      }
      
      if (day.resultLabel === 'gentle') gentle++;
      else if (day.resultLabel === 'normal') normal++;
      else if (day.resultLabel === 'strong') strong++;
      else if (day.resultLabel === 'rest') rest++;
    }
  });
  
  document.getElementById('week-showed-up').textContent = `${showedUp}/7`;
  document.getElementById('week-gentle').textContent = gentle;
  document.getElementById('week-normal').textContent = normal;
  document.getElementById('week-strong').textContent = strong;
  document.getElementById('week-rest').textContent = rest;
}

function updateMonthlySummary() {
  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth();
  const lastDay = new Date(year, month + 1, 0).getDate();
  
  let showedUp = 0, gentle = 0, normal = 0, strong = 0, rest = 0;
  
  for (let day = 1; day <= lastDay; day++) {
    const dateStr = formatDate(new Date(year, month, day));
    const dayObj = dayData[dateStr];
    
    if (dayObj) {
      const allCategories = ['lessons', 'homework', 'revision', 'korean', 'greek', 'hebrew', 'german', 'training'];
      let totalCompleted = 0;
      
      allCategories.forEach(cat => {
        if (dayObj.tasks[cat]) {
          totalCompleted += dayObj.tasks[cat].filter(t => t.done).length;
        }
      });
      
      if (totalCompleted > 0 || dayObj.restDay) {
        showedUp++;
      }
      
      if (dayObj.resultLabel === 'gentle') gentle++;
      else if (dayObj.resultLabel === 'normal') normal++;
      else if (dayObj.resultLabel === 'strong') strong++;
      else if (dayObj.resultLabel === 'rest') rest++;
    }
  }
  
  document.getElementById('month-showed-up').textContent = showedUp;
  document.getElementById('month-gentle').textContent = gentle;
  document.getElementById('month-normal').textContent = normal;
  document.getElementById('month-strong').textContent = strong;
  document.getElementById('month-rest').textContent = rest;
}

/* ========================================
   DAY DETAIL VIEW
   ======================================== */

function showDayDetail(dateStr) {
  const day = dayData[dateStr];
  const content = document.getElementById('day-detail-content');
  
  if (!day) {
    content.innerHTML = '<div class="empty-state"><div class="empty-state-icon">📅</div><p>No data for this day</p></div>';
  } else {
    let html = `
      <div class="day-detail">
        <div class="day-detail-header">
          <div class="day-detail-date">${getReadableDate(dateStr)}</div>
          <div class="day-detail-energy">Energy: ${day.energy} ${day.restDay ? '• Rest Day' : ''}</div>
        </div>
        
        <div class="day-result ${day.resultLabel}">
          ${day.resultLabel === 'rest' ? '🌱 Rest Day' : 
            day.resultLabel === 'gentle' ? '🌱 Gentle Day' :
            day.resultLabel === 'normal' ? '🌤 Normal Day' : '🔥 Strong Day'}
        </div>
    `;
    
    // Studies
    const studiesCategories = ['lessons', 'homework', 'revision'];
    const hasStudies = studiesCategories.some(cat => day.tasks[cat] && day.tasks[cat].length > 0);
    
    if (hasStudies) {
      html += '<div class="sub-card"><h4>📚 Studies</h4>';
      studiesCategories.forEach(cat => {
        if (day.tasks[cat] && day.tasks[cat].length > 0) {
          const completed = day.tasks[cat].filter(t => t.done).length;
          html += `<div style="margin-top: 8px;"><strong>${cat.charAt(0).toUpperCase() + cat.slice(1)}:</strong> ${completed}/${day.tasks[cat].length}<ul style="margin-left: 20px;">`;
          day.tasks[cat].forEach(task => {
            html += `<li>${task.done ? '✓' : '○'} ${task.text}</li>`;
          });
          html += '</ul></div>';
        }
      });
      html += '</div>';
    }
    
    // Languages
    const languageCategories = ['korean', 'greek', 'hebrew', 'german'];
    const hasLanguages = languageCategories.some(cat => day.tasks[cat] && day.tasks[cat].length > 0);
    
    if (hasLanguages) {
      html += '<div class="sub-card"><h4>🌍 Languages</h4>';
      languageCategories.forEach(cat => {
        if (day.tasks[cat] && day.tasks[cat].length > 0) {
          const completed = day.tasks[cat].filter(t => t.done).length;
          const flag = cat === 'korean' ? '🇰🇷' : cat === 'greek' ? '🇬🇷' : cat === 'hebrew' ? '🇮🇱' : '🇩🇪';
          html += `<div style="margin-top: 8px;"><strong>${flag} ${cat.charAt(0).toUpperCase() + cat.slice(1)}:</strong> ${completed}/${day.tasks[cat].length}<ul style="margin-left: 20px;">`;
          day.tasks[cat].forEach(task => {
            html += `<li>${task.done ? '✓' : '○'} ${task.text}</li>`;
          });
          html += '</ul></div>';
        }
      });
      html += '</div>';
    }
    
    // Training
    if (day.tasks.training && day.tasks.training.length > 0) {
      const completed = day.tasks.training.filter(t => t.done).length;
      html += `<div class="sub-card"><h4>🏋️ Training (${completed}/${day.tasks.training.length})</h4><ul>`;
      day.tasks.training.forEach(task => {
        html += `<li>${task.done ? '✓' : '○'} ${task.text}</li>`;
      });
      html += '</ul></div>';
    }
    
    // Reflection
    if (day.reflection.proud || day.reflection.release) {
      html += '<div class="sub-card">';
      if (day.reflection.proud) {
        html += `<div><strong>Proud of:</strong> ${day.reflection.proud}</div>`;
      }
      if (day.reflection.release) {
        html += `<div style="margin-top: 8px;"><strong>Released:</strong> ${day.reflection.release}</div>`;
      }
      html += '</div>';
    }
    
    html += '</div>';
    content.innerHTML = html;
  }
  
  document.getElementById('day-detail-modal').classList.add('active');
}

/* ========================================
   PARKING LOT
   ======================================== */

window.parkingLotTasks = [];

function renderParkingLot() {
  const container = document.getElementById('parking-list-container');
  const empty = document.getElementById('parking-empty');
  
  if (!window.parkingLotTasks || window.parkingLotTasks.length === 0) {
    container.innerHTML = '';
    empty.style.display = 'block';
    return;
  }
  
  empty.style.display = 'none';
  container.innerHTML = '';
  
  window.parkingLotTasks.forEach(task => {
    const div = document.createElement('div');
    div.className = 'task-item' + (task.done ? ' completed' : '');
    div.style.cssText = 'background: #D8C4A1; margin-bottom: 12px;';
    
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = task.done;
    checkbox.addEventListener('change', () => {
      task.done = checkbox.checked;
      renderParkingLot();
      saveData();
    });
    
    const text = document.createElement('div');
    text.className = 'task-text';
    text.textContent = task.text;
    
    div.appendChild(checkbox);
    div.appendChild(text);
    container.appendChild(div);
  });
}

/* ========================================
   MODAL HELPERS
   ======================================== */

function closeModal(modalId) {
  document.getElementById(modalId).classList.remove('active');
}

// Close modal on background click
document.addEventListener('click', (e) => {
  if (e.target.classList.contains('modal')) {
    e.target.classList.remove('active');
  }
});

/* ========================================
   DATA PERSISTENCE
   ======================================== */

function saveData() {
  try {
    localStorage.setItem('mentalLoadKiller_dayData', JSON.stringify(dayData));
    localStorage.setItem('mentalLoadKiller_parkingLot', JSON.stringify(window.parkingLotTasks || []));
  } catch (e) {
    console.error('Error saving data:', e);
  }
}

function loadData() {
  try {
    const saved = localStorage.getItem('mentalLoadKiller_dayData');
    if (saved) {
      Object.assign(dayData, JSON.parse(saved));
    }
    
    const parking = localStorage.getItem('mentalLoadKiller_parkingLot');
    if (parking) {
      window.parkingLotTasks = JSON.parse(parking);
    }
  } catch (e) {
    console.error('Error loading data:', e);
  }
}

/* ========================================
   INITIALIZATION
   ======================================== */

document.addEventListener('DOMContentLoaded', () => {
  loadData();
  renderToday();
  
  // Auto-save every 30 seconds
  setInterval(saveData, 30000);
  
  // Save on page unload
  window.addEventListener('beforeunload', saveData);
  
  console.log('Mental Load Killer V2 initialized! 🌱');
});
