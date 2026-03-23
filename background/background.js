// Background Service Worker

// Initialize Context Menu on Install
chrome.runtime.onInstalled.addListener(() => {
    chrome.contextMenus.create({
        id: "save-to-student-buddy",
        title: "Save to Student Buddy",
        contexts: ["selection"]
    });
    console.log("Student Buddy Extension Installed");
});

// Handle Context Menu Clicks
chrome.contextMenus.onClicked.addListener((info, tab) => {
    if (info.menuItemId === "save-to-student-buddy" && info.selectionText) {
        saveNote(info.selectionText, tab.url, tab.title);
    }
});

// Save Note Function
function saveNote(text, url, title) {
    const note = {
        id: Date.now().toString(),
        text: text,
        url: url,
        source: title,
        timestamp: new Date().toISOString(),
        tags: ["Uncategorized"] // Default tag
    };

    chrome.storage.local.get(["notes"], (result) => {
        const notes = result.notes || [];
        notes.push(note);
        chrome.storage.local.set({ notes: notes }, () => {
            console.log("Note saved:", note);
        });
    });
}

// --- FOCUS MODE ---
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "updateFocusMode") {
        updateBlockingRules(request.value);
    } else if (request.action === "updateBlockedSites") {
        // If mode is currently ON, we need to refresh rules
        chrome.storage.local.get(['focusMode'], (res) => {
            if (res.focusMode) {
                updateBlockingRules(true);
            }
        });
    } else if (request.action === "startTimer") {
        startTimer(request.minutes, request.taskName);
    } else if (request.action === "pauseTimer") {
        pauseTimer();
    } else if (request.action === "resetTimer") {
        resetTimer();
    }
});

function updateBlockingRules(isEnabled) {
    chrome.storage.local.get(['blockedSites'], (result) => {
        const sites = result.blockedSites || [];

        chrome.declarativeNetRequest.getDynamicRules((existingRules) => {
            const removeRuleIds = existingRules.map(rule => rule.id);

            const newRules = [];
            if (isEnabled && sites.length > 0) {
                sites.forEach((site, index) => {
                    newRules.push({
                        id: index + 1,
                        priority: 1,
                        action: { type: "block" },
                        condition: { urlFilter: site, resourceTypes: ["main_frame"] }
                    });
                });
            }

            chrome.declarativeNetRequest.updateDynamicRules({
                removeRuleIds: removeRuleIds,
                addRules: newRules
            }, () => {
                console.log("Blocking rules updated. Enabled:", isEnabled);
            });
        });
    });
}

// --- POMODORO TIMER ---
const ALARM_NAME = "pomodoro-timer";
const DEFAULT_TIME = 25 * 60; // 25 minutes in seconds

// Initialize timer state if not set
chrome.runtime.onInstalled.addListener(() => {
    chrome.storage.local.set({
        timer: {
            timeLeft: DEFAULT_TIME,
            isRunning: false,
            lastStartTime: null // Use this to calculate elapsed time
        }
    });
});

function startTimer(customMinutes, taskName) {
    chrome.storage.local.get(['timer'], (res) => {
        let timer = res.timer || {};
        
        if (!timer.isRunning) {
            timer.isRunning = true;
            timer.totalMinutes = customMinutes || 25;
            timer.taskName = taskName || "Study Session";
            
            let durationSeconds;
            if (timer.timeLeft > 0 && timer.timeLeft !== (timer.totalMinutes * 60)) {
                // Resume from paused
                durationSeconds = timer.timeLeft;
            } else {
                // New start
                durationSeconds = timer.totalMinutes * 60;
            }

            const now = Date.now();
            const targetTime = now + (durationSeconds * 1000);

            chrome.storage.local.set({
                timer: {
                    isRunning: true,
                    targetTime: targetTime,
                    timeLeft: durationSeconds,
                    taskName: timer.taskName,
                    totalMinutes: timer.totalMinutes
                }
            });

            chrome.alarms.create(ALARM_NAME, { when: targetTime });

            // Auto-Enable Focus Mode
            updateBlockingRules(true);
            chrome.storage.local.set({ focusMode: true });
        }
    });
}

function pauseTimer() {
    chrome.storage.local.get(['timer'], (res) => {
        const timer = res.timer;
        if (timer && timer.isRunning) {
            const now = Date.now();
            const remaining = Math.max(0, Math.ceil((timer.targetTime - now) / 1000));

            chrome.storage.local.set({
                timer: {
                    isRunning: false,
                    timeLeft: remaining,
                    targetTime: null,
                    totalMinutes: timer.totalMinutes,
                    taskName: timer.taskName
                }
            });
            chrome.alarms.clear(ALARM_NAME);

            // Disable Focus Mode
            updateBlockingRules(false);
            chrome.storage.local.set({ focusMode: false });
        }
    });
}

function resetTimer() {
    chrome.storage.local.get(['timer'], (res) => {
        const timer = res.timer || {};
        chrome.storage.local.set({
            timer: {
                isRunning: false,
                timeLeft: (timer.totalMinutes || 25) * 60,
                targetTime: null,
                totalMinutes: timer.totalMinutes,
                taskName: timer.taskName
            }
        });
        chrome.alarms.clear(ALARM_NAME);
    });
}

// Handle Alarm (Timer Finished)
chrome.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === ALARM_NAME) {
        // Timer finished
        chrome.storage.local.get(['timer'], (res) => {
            const timer = res.timer;
            if (timer && timer.isRunning) {
                const sessionMins = timer.totalMinutes || 25;
                const taskFinished = timer.taskName || "Study Session";

                chrome.storage.local.set({
                    timer: {
                        isRunning: false,
                        timeLeft: sessionMins * 60,
                        targetTime: null,
                        totalMinutes: sessionMins,
                        taskName: ''
                    }
                });

                // Log Session immediately
                logSession(sessionMins);

                // Disable Focus Mode
                updateBlockingRules(false);
                chrome.storage.local.set({ focusMode: false });

                // Notify with Task Name included
                chrome.notifications.create({
                    type: "basic",
                    iconUrl: "../icon_files/icons.png",
                    title: `Done: ${taskFinished}`,
                    message: `Great job focusing for ${sessionMins} minutes! Take a break.`
                });

                // Play Sound & Alert via active tab
                chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
                    if (tabs && tabs[0]) {
                        chrome.scripting.executeScript({
                            target: { tabId: tabs[0].id },
                            func: (finishedTask) => {
                                try {
                                    const ctx = new (window.AudioContext || window.webkitAudioContext)();
                                    const osc = ctx.createOscillator();
                                    const gain = ctx.createGain();
                                    osc.type = 'sine';
                                    osc.frequency.setValueAtTime(880, ctx.currentTime);
                                    osc.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 1);
                                    
                                    gain.gain.setValueAtTime(1, ctx.currentTime);
                                    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 1);
                                    
                                    osc.connect(gain);
                                    gain.connect(ctx.destination);
                                    
                                    osc.start();
                                    osc.stop(ctx.currentTime + 1);
                                } catch (e) { console.error(e); }
                                
                                alert(`⏱️ Student Buddy: Session Complete!\nGreat job focusing on: ${finishedTask}`);
                            },
                            args: [taskFinished]
                        }).catch(err => console.log("Failed to inject audio/alert:", err));
                    }
                });
            }
        });
    }
});

function logSession(minutes) {
    const today = new Date().toLocaleDateString();
    chrome.storage.local.get(['sessions'], (result) => {
        const sessions = result.sessions || {};
        if (!sessions[today]) {
            sessions[today] = 0;
        }
        sessions[today] += minutes;

        chrome.storage.local.set({ sessions: sessions }, () => {
            console.log("Session logged:", sessions);
        });
    });
}
