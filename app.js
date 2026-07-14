// ==========================================================================
// 1. DATA STATE & CONFIGURATION (ဒေတာ သိမ်းဆည်းမှုအပိုင်း)
// ==========================================================================

// Portfolio မှာ စဖွင့်ချင်း visual လှလှပပ မြင်ရအောင် ထည့်ပေးထားတဲ့ နမူနာ Task များ
const defaultTasks = [
    {
        id: '1',
        title: 'Premium Task Manager Dashboard UI',
        desc: 'Optimize the layout structure and CSS animations for the Task Manager Application to look flawless.',
        date: new Date().toISOString().split('T')[0], // ယနေ့ရက်စွဲ
        priority: 'high',
        completed: false
    },
    {
        id: '2',
        title: 'Review System Design Patterns',
        desc: 'Learn high-level system components and scalable architecture strategies for upcoming senior role interviews.',
        date: new Date().toISOString().split('T')[0], // ယနေ့ရက်စွဲ
        priority: 'medium',
        completed: true
    },
    {
        id: '3',
        title: 'Update Portfolio on GitHub',
        desc: 'Host the completed project and design system on GitHub Pages with a robust README documentation.',
        date: new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0], // နောက် ၂ ရက်အကြာ
        priority: 'low',
        completed: false
    }
];

// LocalStorage ထဲက ဒေတာကို ဆွဲယူမည်၊ မရှိပါက နမူနာ Task များကို သုံးမည်
let tasks = JSON.parse(localStorage.getItem('tasks')) || defaultTasks;
let activeFilter = 'all';
let searchQuery = '';

// HTML Elements များကို ရွေးချယ်ခြင်း (DOM Selectors)
const tasksContainer = document.getElementById('tasks-container');
const emptyState = document.getElementById('empty-state');
const totalCountEl = document.getElementById('total-count');
const completedCountEl = document.getElementById('completed-count');
const progressPercentageEl = document.getElementById('progress-percentage');
const progressFillEl = document.getElementById('progress-fill');
const currentViewTitle = document.getElementById('current-view-title');

// Modal Element များ
const taskModal = document.getElementById('task-modal');
const openModalBtn = document.getElementById('open-modal-btn');
const closeModalBtn = document.getElementById('close-modal-btn');
const cancelModalBtn = document.getElementById('cancel-modal-btn');
const taskForm = document.getElementById('task-form');

// Filter & Search Input များ
const menuItems = document.querySelectorAll('.menu-item');
const searchInput = document.getElementById('search-input');
const themeToggle = document.getElementById('theme-toggle');

// ==========================================================================
// 2. CORE TASKS LOGIC (CRUD & Rendering အပိုင်း)
// ==========================================================================

// ဒေတာပြောင်းလဲတိုင်း browser ထဲမှာ သိမ်းဆည်းပေးမည့် function
function saveTasksToLocalStorage() {
    localStorage.setItem('tasks', JSON.stringify(tasks));
}

function isToday(dateStr) {
    const today = new Date().toISOString().split('T')[0];
    return dateStr === today;
}

function isUpcoming(dateStr) {
    const today = new Date().toISOString().split('T')[0];
    return dateStr > today;
}

// Dashboard က ဂဏန်းတွေနဲ့ Progress Bar ကို အလိုအလျောက် တွက်ချက်ပေးမည့် အပိုင်း
function updateAnalytics() {
    const total = tasks.length;
    const completed = tasks.filter(t => t.completed).length;
    const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;

    totalCountEl.textContent = total;
    completedCountEl.textContent = completed;
    progressPercentageEl.textContent = `${percentage}%`;
    progressFillEl.style.width = `${percentage}%`;
}

// Task Layout များကို မျက်နှာပြင်ပေါ်တွင် ဆွဲသားပေးမည့် function
function renderTasks() {
    // အမျိုးအစားအလိုက် Filter စစ်ထုတ်ခြင်း
    let filteredTasks = tasks.filter(task => {
        if (activeFilter === 'today') return isToday(task.date);
        if (activeFilter === 'upcoming') return isUpcoming(task.date);
        if (activeFilter === 'completed') return task.completed;
        return true; 
    });

    // Search Box က စာသားအလိုက် ထပ်မံစစ်ထုတ်ခြင်း
    if (searchQuery.trim() !== '') {
        filteredTasks = filteredTasks.filter(task => 
            task.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
            task.desc.toLowerCase().includes(searchQuery.toLowerCase())
        );
    }

    // Task မရှိပါက Empty State အလှပုံစံကို ပြသခြင်း
    if (filteredTasks.length === 0) {
        tasksContainer.style.display = 'none';
        emptyState.style.display = 'block';
    } else {
        tasksContainer.style.display = 'grid';
        emptyState.style.display = 'none';

        tasksContainer.innerHTML = '';
        filteredTasks.forEach(task => {
            const card = document.createElement('div');
            card.className = `task-card priority-${task.priority} ${task.completed ? 'completed' : ''}`;
            card.dataset.id = task.id;

            card.innerHTML = `
                <div class="task-header-row">
                    <div class="task-title-area">
                        <h3 class="task-title">${escapeHTML(task.title)}</h3>
                    </div>
                    <div class="task-actions-area">
                        <button class="action-btn complete" onclick="toggleTaskComplete('${task.id}')" title="Mark as Complete">
                            <i class="fa-solid fa-check"></i>
                        </button>
                        <button class="action-btn delete" onclick="deleteTask('${task.id}')" title="Delete Task">
                            <i class="fa-solid fa-trash-can"></i>
                        </button>
                    </div>
                </div>
                <p class="task-desc">${escapeHTML(task.desc)}</p>
                <div class="task-footer-row">
                    <div class="task-meta-date">
                        <i class="fa-regular fa-calendar"></i>
                        <span>${formatDate(task.date)}</span>
                    </div>
                    <div class="task-badge-area">
                        <span class="badge ${task.priority}">${task.priority}</span>
                    </div>
                </div>
            `;
            tasksContainer.appendChild(card);
        });
    }

    updateAnalytics();
}

// Task တစ်ခုကို ပြီးမြောက်ကြောင်း (သို့) မပြီးသေးကြောင်း အမှန်ခြစ်ပြောင်းလဲခြင်း
function toggleTaskComplete(id) {
    tasks = tasks.map(task => {
        if (task.id === id) {
            return { ...task, completed: !task.completed };
        }
        return task;
    });
    saveTasksToLocalStorage();
    renderTasks();
}

// Task ကို ဖျက်ပစ်ခြင်း
function deleteTask(id) {
    if (confirm("ဒီ Task ကို ဖျက်ပစ်ရန် သေချာပါသလား?")) {
        tasks = tasks.filter(task => task.id !== id);
        saveTasksToLocalStorage();
        renderTasks();
    }
}

// ==========================================================================
// 3. EVENT LISTENERS (အသုံးပြုသူ လုပ်ဆောင်ချက်များအား ဖမ်းယူခြင်း)
// ==========================================================================

// Sidebar က Menu တွေ နှိပ်ရင် ပြောင်းလဲအလုပ်လုပ်ရန်
menuItems.forEach(item => {
    item.addEventListener('click', () => {
        menuItems.forEach(btn => btn.classList.remove('active'));
        item.classList.add('active');
        
        activeFilter = item.getAttribute('data-filter');
        currentViewTitle.textContent = item.querySelector('span').textContent;
        renderTasks();
    });
});

// Search ရိုက်နေစဉ် စာလုံးများကို ဖမ်းယူစစ်ဆေးရန်
searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    renderTasks();
});

// Dark/Light Theme ခလုတ် အလုပ်လုပ်ရန်
const currentTheme = localStorage.getItem('theme') || 'light';
document.documentElement.setAttribute('data-theme', currentTheme);
updateThemeIcon(currentTheme);

themeToggle.addEventListener('click', () => {
    let theme = document.documentElement.getAttribute('data-theme');
    let newTheme = theme === 'light' ? 'dark' : 'light';
    
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    updateThemeIcon(newTheme);
});

function updateThemeIcon(theme) {
    if (theme === 'dark') {
        themeToggle.innerHTML = `<i class="fa-solid fa-sun"></i> <span>Light Mode</span>`;
    } else {
        themeToggle.innerHTML = `<i class="fa-solid fa-moon"></i> <span>Dark Mode</span>`;
    }
}

// Modal Form (Popup Window) ဖွင့်ခြင်း/ပိတ်ခြင်း
openModalBtn.addEventListener('click', () => {
    taskModal.classList.add('active');
    document.getElementById('task-date').value = new Date().toISOString().split('T')[0];
});

function closeModal() {
    taskModal.classList.remove('active');
    taskForm.reset();
}

closeModalBtn.addEventListener('click', closeModal);
cancelModalBtn.addEventListener('click', closeModal);

taskModal.addEventListener('click', (e) => {
    if (e.target === taskModal) closeModal();
});

// Form တင်လိုက်သည့်အခါ Task အသစ် သိမ်းဆည်းခြင်း
taskForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const title = document.getElementById('task-title').value;
    const desc = document.getElementById('task-desc').value;
    const date = document.getElementById('task-date').value;
    const priority = document.getElementById('task-priority').value;

    const newTask = {
        id: Date.now().toString(), // Unique ID ထုတ်ပေးခြင်း
        title,
        desc,
        date,
        priority,
        completed: false
    };

    tasks.unshift(newTask); // အသစ်ကို ထိပ်ဆုံးက ထည့်မည်
    saveTasksToLocalStorage();
    renderTasks();
    closeModal();
});

// ==========================================================================
// 4. HELPER UTILITY FUNCTIONS (အထောက်အကူပြု function များ)
// ==========================================================================

// ရက်စွဲကို ပြက္ခဒိန်ပုံစံ စာသားပြောင်းလဲခြင်း (ဥပမာ - Jul 14, 2026)
function formatDate(dateString) {
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', options);
}

// XSS Attack (Hacking) မဖြစ်အောင် ကာကွယ်ရန် သတ်မှတ်ချက်
function escapeHTML(str) {
    return str.replace(/[&<>'"]/g, 
        tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[tag] || tag)
    );
}

// Dropdowns Selectors
const notiBtn = document.getElementById('noti-btn');
const notiDropdown = document.getElementById('noti-dropdown');
const notiBadge = document.getElementById('noti-badge');
const notiList = document.getElementById('noti-list');

const profileBtn = document.getElementById('profile-btn');
const profileDropdown = document.getElementById('profile-dropdown');
const profileUserName = document.getElementById('profile-user-name');
const editNameBtn = document.getElementById('edit-name-btn');
const resetAppBtn = document.getElementById('reset-app-btn');

// ၁။ ရက်လွန် (Overdue) ဖြစ်နေတဲ့ Task တွေကို စစ်ဆေးပြီး Notification ပြပေးမည့် စနစ်
function checkNotifications() {
    const todayStr = new Date().toISOString().split('T')[0];
    // မပြီးသေးဘဲ သတ်မှတ်ရက် ကျော်လွန်နေသော တာဝန်များကို ရှာဖွေခြင်း
    const overdueTasks = tasks.filter(t => !t.completed && t.date < todayStr);

    notiList.innerHTML = '';

    if (overdueTasks.length > 0) {
        notiBadge.style.display = 'block'; // အနီရောင်အစက်လေး ပြမည်
        overdueTasks.forEach(task => {
            const item = document.createElement('div');
            item.className = 'noti-item alert';
            item.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i> <strong>Overdue:</strong> "${escapeHTML(task.title)}" is past its due date!`;
            notiList.appendChild(item);
        });
    } else {
        notiBadge.style.display = 'none'; // Notification မရှိရင် ဖျောက်မည်
        const item = document.createElement('div');
        item.className = 'noti-item empty';
        item.textContent = 'No new notifications';
        notiList.appendChild(item);
    }
}

// ၂။ Profile နာမည်ကို စနစ်တကျ ထိန်းသိမ်းခြင်း
function loadUserProfile() {
    const savedName = localStorage.getItem('username') || 'John Mason';
    profileUserName.textContent = savedName;
    
    // နာမည်ရဲ့ ရှေ့စာလုံးကို Avatar အဖြစ် ယူခြင်း (ဥပမာ - John Mason -> JM)
    const initials = savedName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    profileBtn.textContent = initials || 'U';
}

// Dropdown များ နှိပ်လျှင် ပွင့်/ပိတ် ပြုလုပ်ခြင်း
notiBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    notiDropdown.classList.toggle('show');
    profileDropdown.classList.remove('show');
});

profileBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    profileDropdown.classList.toggle('show');
    notiDropdown.classList.remove('show');
});

// မျက်နှာပြင် အလွတ်နေရာကို နှိပ်လျှင် Dropdown များ အလိုအလျောက် ပိတ်သွားစေရန်
document.addEventListener('click', () => {
    notiDropdown.classList.remove('show');
    profileDropdown.classList.remove('show');
});

// နာမည်ပြောင်းလဲခြင်း (Change Name Function)
editNameBtn.addEventListener('click', () => {
    const currentName = profileUserName.textContent;
    const newName = prompt('Enter your name:', currentName);
    if (newName && newName.trim() !== '') {
        localStorage.setItem('username', newName.trim());
        loadUserProfile();
    }
});

// ဒေတာအားလုံးကို စက်ထဲက ဖျက်ပြီး App ကို မူလအတိုင်း Reset ချခြင်း
resetAppBtn.addEventListener('click', () => {
    if (confirm('App data အားလုံးကို ဖျက်ပစ်ပြီး မူလအတိုင်း Reset လုပ်မှာ သေချာပါသလား?')) {
        localStorage.clear();
        window.location.reload(); // Page ကို ပြန်ဖွင့်ပြီး default တန်ဖိုးများ ပြန်ယူမည်
    }
});

// App စတင်ပွင့်လာချိန်တွင် အလုပ်လုပ်ရန် စတင်နှိုးဆော်ခြင်း
renderTasks();
// renderTasks() function ရဲ့ အပိတ်နားနား (updateAnalytics() ပြီးလျှင်) ထည့်ပေးပါ
checkNotifications();
// အောက်ဆုံးနားက renderTasks(); ရဲ့ အပေါ်မှာ ထည့်ပေးပါ
loadUserProfile();