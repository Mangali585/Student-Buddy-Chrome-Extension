document.addEventListener('DOMContentLoaded', () => {
    // Tab Switching
    const tabs = document.querySelectorAll('.tab-btn');
    const panes = document.querySelectorAll('.tab-pane');

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            tabs.forEach(t => t.classList.remove('active'));
            panes.forEach(p => p.classList.remove('active'));

            tab.classList.add('active');
            const tabId = tab.dataset.tab;
            document.getElementById(tabId).classList.add('active');
        });
    });

    // --- FIREBASE AUTHENTICATION ---
    const authOverlay = document.getElementById('auth-overlay');
    const logoutBtn = document.getElementById('logout-btn');

    if (typeof firebase !== 'undefined' && firebase.apps.length > 0) {
        const auth = firebase.auth();

        auth.onAuthStateChanged((user) => {
            if (user) {
                // Fade out overlay
                authOverlay.style.opacity = '0';
                setTimeout(() => authOverlay.style.display = 'none', 400);
                logoutBtn.style.display = 'block';
            } else {
                // Show overlay
                authOverlay.style.display = 'flex';
                authOverlay.style.opacity = '1';
                logoutBtn.style.display = 'none';
            }
        });

        const emailInput = document.getElementById('auth-email');
        const passwordInput = document.getElementById('auth-password');
        const loginBtn = document.getElementById('email-login-btn');
        const signupBtn = document.getElementById('email-signup-btn');
        const errorMsg = document.getElementById('auth-error-msg');

        function showError(msg) {
            errorMsg.textContent = msg;
            errorMsg.style.display = 'block';
        }

        loginBtn.addEventListener('click', () => {
            loginBtn.textContent = 'Logging in...';
            errorMsg.style.display = 'none';
            auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL).then(() => {
                return auth.signInWithEmailAndPassword(emailInput.value, passwordInput.value);
            }).catch(err => {
                showError(err.message);
                loginBtn.textContent = 'Login';
            });
        });

        signupBtn.addEventListener('click', () => {
            signupBtn.textContent = 'Signing up...';
            errorMsg.style.display = 'none';
            auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL).then(() => {
                return auth.createUserWithEmailAndPassword(emailInput.value, passwordInput.value);
            }).catch(err => {
                showError(err.message);
                signupBtn.textContent = 'Sign Up';
            });
        });

        logoutBtn.addEventListener('click', () => auth.signOut());
    } else {
        // Firebase dummy mode (config not filled)
        if(authOverlay) authOverlay.style.display = 'none'; 
    }

    // --- DARK MODE FEATURE ---
    const darkModeToggle = document.getElementById('dark-mode-toggle');
    const darkModeIcon = document.getElementById('dark-mode-icon');

    chrome.storage.local.get(['darkMode'], (result) => {
        if (result.darkMode) {
            document.body.classList.add('dark-mode');
            darkModeToggle.checked = true;
            if(darkModeIcon) darkModeIcon.textContent = '☀️';
        }
    });

    darkModeToggle.addEventListener('change', () => {
        const isDark = darkModeToggle.checked;
        if (isDark) {
            document.body.classList.add('dark-mode');
            if(darkModeIcon) darkModeIcon.textContent = '☀️';
        } else {
            document.body.classList.remove('dark-mode');
            if(darkModeIcon) darkModeIcon.textContent = '🌙';
        }
        chrome.storage.local.set({ darkMode: isDark });
    });

    // --- THOUGHT OF THE DAY ---
    const quotes = [
        "🌱 The secret of getting ahead is getting started.",
        "✨ It always seems impossible until it is done.",
        "⏱️ Don't watch the clock; do what it does. Keep going.",
        "🚀 Success is the sum of small efforts, repeated day in and day out.",
        "💡 The future belongs to those who believe in the beauty of their dreams.",
        "🌟 You don't have to be great to start, but you have to start to be great.",
        "📚 Study while others are sleeping; work while others are loafing."
    ];
    const today = new Date().getDay(); // 0-6
    document.getElementById('daily-quote').textContent = '"' + quotes[today % quotes.length] + '"';

    // --- TASKS / TIMETABLE FEATURE ---
    const taskForm = document.getElementById('add-task-form');
    const taskInput = document.getElementById('new-task-input');
    const taskList = document.getElementById('task-list');

    loadTasks();

    function loadTasks() {
        chrome.storage.local.get(['tasks'], (result) => {
            const tasks = result.tasks || [];
            taskList.innerHTML = '';
            tasks.forEach((task, index) => {
                const li = document.createElement('li');
                li.className = `task-item ${task.completed ? 'completed' : ''}`;
                li.innerHTML = `
                    <input type="checkbox" ${task.completed ? 'checked' : ''} data-index="${index}">
                    <span>${escapeHtml(task.text)}</span>
                    <button class="delete-task-btn" data-index="${index}">&times;</button>
                `;
                taskList.appendChild(li);
            });

            // Add Listeners
            document.querySelectorAll('.task-item input[type="checkbox"]').forEach(check => {
                check.addEventListener('change', (e) => {
                    toggleTaskCompletion(e.target.dataset.index, e.target.checked);
                });
            });

            document.querySelectorAll('.delete-task-btn').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    deleteTask(e.target.dataset.index);
                });
            });
        });
    }

    taskForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = taskInput.value.trim();
        if (text) {
            chrome.storage.local.get(['tasks'], (result) => {
                const tasks = result.tasks || [];
                tasks.push({ text: text, completed: false });
                chrome.storage.local.set({ tasks: tasks }, () => {
                    taskInput.value = '';
                    loadTasks();
                });
            });
        }
    });

    function toggleTaskCompletion(index, isCompleted) {
        chrome.storage.local.get(['tasks'], (result) => {
            const tasks = result.tasks || [];
            if (tasks[index]) {
                tasks[index].completed = isCompleted;
                chrome.storage.local.set({ tasks: tasks }, () => {
                    loadTasks();
                });
            }
        });
    }

    function deleteTask(index) {
        chrome.storage.local.get(['tasks'], (result) => {
            const tasks = result.tasks || [];
            tasks.splice(index, 1);
            chrome.storage.local.set({ tasks: tasks }, () => {
                loadTasks();
            });
        });
    }

    // --- NOTES FEATURE ---
    const noteInput = document.getElementById('note-input');
    const saveNoteBtn = document.getElementById('save-note-btn');
    
    // Formatting buttons
    document.getElementById('format-b').addEventListener('click', () => {
        document.execCommand('bold', false, null);
        noteInput.focus();
    });
    document.getElementById('format-u').addEventListener('click', () => {
        document.execCommand('underline', false, null);
        noteInput.focus();
    });
    document.getElementById('format-h3').addEventListener('click', () => {
        document.execCommand('formatBlock', false, 'H3');
        noteInput.focus();
    });
    document.getElementById('format-ul').addEventListener('click', () => {
        document.execCommand('insertUnorderedList', false, null);
        noteInput.focus();
    });
    document.getElementById('format-ol').addEventListener('click', () => {
        document.execCommand('insertOrderedList', false, null);
        noteInput.focus();
    });
    document.getElementById('format-clear').addEventListener('click', () => {
        document.execCommand('removeFormat', false, null);
        document.execCommand('formatBlock', false, 'DIV'); // resets heading blocks
        noteInput.focus();
    });

    saveNoteBtn.addEventListener('click', () => {
        const htmlContent = noteInput.innerHTML.trim();
        if (htmlContent && htmlContent !== '<br>') {
            saveNewNote(htmlContent);
            noteInput.innerHTML = '';
        }
    });

    function saveNewNote(html) {
        const note = {
            id: Date.now().toString(),
            html: html,
            timestamp: new Date().toLocaleString()
        };
        chrome.storage.local.get(['notes'], (result) => {
            const notes = result.notes || [];
            notes.push(note);
            chrome.storage.local.set({ notes: notes }, () => {
                loadNotes();
            });
        });
    }

    loadNotes();

    function loadNotes() {
        chrome.storage.local.get(['notes'], (result) => {
            const notes = result.notes || [];
            const container = document.getElementById('notes-container');
            container.innerHTML = '';

            if (notes.length === 0) {
                container.innerHTML = '<p class="placeholder-text" style="grid-column: 1;">No notes yet. Add one above!</p>';
                return;
            }

            notes.reverse().forEach((note, index) => { // newest first
                const div = document.createElement('div');
                div.className = 'note-card';
                
                // Fallback for old notes
                const contentHTML = note.html ? note.html : `<p><strong>${escapeHtml(note.source || '')}</strong></p><p>${escapeHtml(note.text || '')}</p>`;
                const dateHTML = `<small style="color: #888;">${note.timestamp || ''}</small>`;
                
                div.innerHTML = `
                    <button class="note-delete" data-index="${notes.length - 1 - index}" title="Delete Note">&times;</button>
                    <div class="note-card-content">${contentHTML}</div>
                    ${dateHTML}
                `;
                container.appendChild(div);
            });

            document.querySelectorAll('.note-delete').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    deleteNote(e.target.dataset.index);
                });
            });
        });
    }

    function deleteNote(index) {
        chrome.storage.local.get(['notes'], (result) => {
            const notes = result.notes || [];
            notes.splice(index, 1);
            chrome.storage.local.set({ notes: notes }, () => {
                loadNotes();
            });
        });
    }

    // --- FOCUS MODE FEATURE ---
    const focusToggle = document.getElementById('focus-toggle-btn');
    const focusStatus = document.getElementById('focus-status');
    const newSiteInput = document.getElementById('new-site-input');
    const addSiteBtn = document.getElementById('add-site-btn');
    const blockedList = document.getElementById('blocked-list');

    // Load Focus State
    chrome.storage.local.get(['focusMode', 'blockedSites'], (result) => {
        focusToggle.checked = result.focusMode || false;
        updateFocusStatus(result.focusMode);
        renderBlockedSites(result.blockedSites || []);
    });

    focusToggle.addEventListener('change', () => {
        const isEnabled = focusToggle.checked;
        chrome.storage.local.set({ focusMode: isEnabled });
        updateFocusStatus(isEnabled);
        // Notify Background to update rules
        chrome.runtime.sendMessage({ action: "updateFocusMode", value: isEnabled });
    });

    function updateFocusStatus(isEnabled) {
        focusStatus.textContent = isEnabled ? "Focus Mode ON 🔥" : "Focus Mode Off";
        focusStatus.style.color = isEnabled ? "green" : "#333";
    }

    addSiteBtn.addEventListener('click', () => {
        const site = newSiteInput.value.trim();
        if (site) {
            chrome.storage.local.get(['blockedSites'], (result) => {
                const sites = result.blockedSites || [];
                if (!sites.includes(site)) {
                    sites.push(site);
                    chrome.storage.local.set({ blockedSites: sites }, () => {
                        renderBlockedSites(sites);
                        newSiteInput.value = '';
                        // Notify background to refresh rules if Focus Mode is active
                        chrome.runtime.sendMessage({ action: "updateBlockedSites" });
                    });
                }
            });
        }
    });

    function renderBlockedSites(sites) {
        blockedList.innerHTML = '';
        sites.forEach(site => {
            const li = document.createElement('li');
            li.textContent = site;
            const btn = document.createElement('button');
            btn.textContent = 'X';
            btn.style.marginLeft = '10px';
            btn.style.color = 'red';
            btn.style.border = 'none';
            btn.style.background = 'none';
            btn.style.cursor = 'pointer';
            btn.onclick = () => removeSite(site);
            li.appendChild(btn);
            blockedList.appendChild(li);
        });
    }

    function removeSite(site) {
        chrome.storage.local.get(['blockedSites'], (result) => {
            const sites = result.blockedSites || [];
            const newSites = sites.filter(s => s !== site);
            chrome.storage.local.set({ blockedSites: newSites }, () => {
                renderBlockedSites(newSites);
                // Notify background
                chrome.runtime.sendMessage({ action: "updateBlockedSites" });
            });
        });
    }

    // Utility
    function escapeHtml(text) {
        return text
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    // --- TIMER INTEGRATION ---
    const timeDisplay = document.getElementById('time');
    const startBtn = document.getElementById('start-btn');
    const pauseBtn = document.getElementById('pause-btn');
    const resetBtn = document.getElementById('reset-btn');
    const activeTaskDisplay = document.getElementById('active-task-display');

    startBtn.addEventListener('click', () => {
        const minsInput = document.getElementById('timer-mins').value;
        const taskInput = document.getElementById('timer-task').value.trim();
        const mins = parseInt(minsInput) || 25;
        chrome.runtime.sendMessage({ 
            action: "startTimer", 
            minutes: mins, 
            taskName: taskInput 
        });
    });

    pauseBtn.addEventListener('click', () => chrome.runtime.sendMessage({ action: "pauseTimer" }));
    resetBtn.addEventListener('click', () => chrome.runtime.sendMessage({ action: "resetTimer" }));

    // Update Timer Display
    setInterval(updateTimerUI, 1000);
    updateTimerUI(); // Initial call

    function updateTimerUI() {
        chrome.storage.local.get(['timer'], (res) => {
            const timer = res.timer;
            if (!timer) return;

            let secondsLeft = timer.timeLeft;
            if (timer.isRunning && timer.targetTime) {
                const now = Date.now();
                secondsLeft = Math.max(0, Math.ceil((timer.targetTime - now) / 1000));
            }

            const minutes = Math.floor(secondsLeft / 60);
            const seconds = secondsLeft % 60;
            const timerIcon = document.getElementById('timer-icon');

            timeDisplay.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

            if (timer.isRunning && timer.taskName) {
                timeDisplay.classList.add('running-pulse');
                if(timerIcon) timerIcon.classList.add('running-hourglass');
                activeTaskDisplay.textContent = `Focusing on: ${timer.taskName}`;
                document.getElementById('timer-task').disabled = true;
                document.getElementById('timer-mins').disabled = true;
            } else {
                timeDisplay.classList.remove('running-pulse');
                if(timerIcon) timerIcon.classList.remove('running-hourglass');
                activeTaskDisplay.textContent = '';
                document.getElementById('timer-task').disabled = false;
                document.getElementById('timer-mins').disabled = false;
            }
        });
    }

    // --- ANALYTICS ---
    updateStats();
    function updateStats() {
        chrome.storage.local.get(['sessions'], (result) => {
            const sessions = result.sessions || {};
            const today = new Date().toLocaleDateString();
            const minutes = sessions[today] || 0;
            document.getElementById('session-count').textContent = `${minutes} min`;
        });
    }

    // Also send an update blocked sites message when adding/removing
    // ... (This hook should be added to addSite/removeSite above, but for now the background listens)
    // We need to modify addSite/removeSite to send the message.

    // Hooking into existing functions via reassignment (simpler for this edit)
    /* 
       Note: The previous addSite function was:
       chrome.storage.local.set({ blockedSites: sites }, () => { ... });
       
       We should ideally edit that block directly. 
       Use 'view_code_item' or just trust I can edit it in next turn or let it be. 
       The backgound listener 'updateBlockedSites' exists now.
       So I should call it.
       I will use a separate replace_call to inject that message into the existing 'addSite' logic if needed, 
       but for now, let's just get the timer working.
    */
});
