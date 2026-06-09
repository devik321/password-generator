// ========== DOM Elements ==========
const passwordInput = document.getElementById('password');
const copyBtn = document.getElementById('copy-btn');
const refreshBtn = document.getElementById('refresh-btn');
const visibilityToggle = document.getElementById('visibility-toggle');
const lengthSlider = document.getElementById('length-slider');
const lengthValue = document.getElementById('length-value');
const increaseLength = document.getElementById('increase-length');
const decreaseLength = document.getElementById('decrease-length');
const uppercaseCheck = document.getElementById('uppercase');
const lowercaseCheck = document.getElementById('lowercase');
const numbersCheck = document.getElementById('numbers');
const symbolsCheck = document.getElementById('symbols');
const similarCheck = document.getElementById('similar');
const ambiguousCheck = document.getElementById('ambiguous');
const generateBtn = document.getElementById('generate-btn');
const strengthIndicator = document.getElementById('strength-indicator');
const strengthText = document.getElementById('strength-text');
const historyList = document.getElementById('history-list');
const historyCount = document.getElementById('history-count');
const clearHistoryBtn = document.getElementById('clear-history');
const toast = document.getElementById('toast');
const toastMessage = document.getElementById('toast-message');
const darkModeToggle = document.getElementById('dark-mode-toggle');
const exportBtn = document.getElementById('export-btn');
const importBtn = document.getElementById('import-btn');
const importFile = document.getElementById('import-file');
const modeBtns = document.querySelectorAll('.mode-btn');
const detailLength = document.getElementById('detail-length');
const detailEntropy = document.getElementById('detail-entropy');
const detailCrackTime = document.getElementById('detail-crack-time');

// ========== State ==========
let currentMode = 'random';
let passwordHistory = JSON.parse(localStorage.getItem('passwordHistory')) || [];
let isPasswordVisible = false;

// Character sets
const CHAR_SETS = {
    uppercase: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
    lowercase: 'abcdefghijklmnopqrstuvwxyz',
    numbers: '0123456789',
    symbols: '!@#$%^&*()_+-=[]{}|;:,.<>?',
    similar: 'il1Lo0O',
    ambiguous: '{}[]()/\'"`~,;:.<>',
    vowels: 'aeiou',
    consonants: 'bcdfghjklmnpqrstvwxyz'
};

// ========== Initialize ==========
function init() {
    loadDarkMode();
    updateLengthDisplay();
    generatePassword();
    renderHistory();
    setupEventListeners();
}

function setupEventListeners() {
    lengthSlider.addEventListener('input', updateLengthDisplay);
    generateBtn.addEventListener('click', generatePassword);
    refreshBtn.addEventListener('click', generatePassword);
    copyBtn.addEventListener('click', copyPassword);
    visibilityToggle.addEventListener('click', togglePasswordVisibility);
    clearHistoryBtn.addEventListener('click', clearHistory);
    darkModeToggle.addEventListener('click', toggleDarkMode);
    exportBtn.addEventListener('click', exportPasswords);
    importBtn.addEventListener('click', () => importFile.click());
    importFile.addEventListener('change', importPasswords);
    increaseLength.addEventListener('click', () => changeLength(1));
    decreaseLength.addEventListener('click', () => changeLength(-1));
    
    // Mode buttons
    modeBtns.forEach(btn => {
        btn.addEventListener('click', (e) => switchMode(e.target.dataset.mode));
    });
    
    // Auto-generate on option change
    [uppercaseCheck, lowercaseCheck, numbersCheck, symbolsCheck, similarCheck, ambiguousCheck]
        .forEach(checkbox => {
            checkbox.addEventListener('change', () => {
                validateOptions();
                generatePassword();
            });
        });
    
    // Keyboard shortcut
    document.addEventListener('keydown', (e) => {
        if (e.ctrlKey && e.key === 'g') {
            e.preventDefault();
            generatePassword();
        }
        if (e.ctrlKey && e.key === 'c' && document.activeElement !== passwordInput) {
            e.preventDefault();
            copyPassword();
        }
    });
}

// ========== Dark Mode ==========
function toggleDarkMode() {
    const html = document.documentElement;
    const currentTheme = html.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? '' : 'dark';
    
    html.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    
    const icon = darkModeToggle.querySelector('i');
    icon.className = newTheme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
}

function loadDarkMode() {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme) {
        document.documentElement.setAttribute('data-theme', savedTheme);
        const icon = darkModeToggle.querySelector('i');
        icon.className = savedTheme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
    }
}

// ========== Length Control ==========
function updateLengthDisplay() {
    const length = parseInt(lengthSlider.value);
    lengthValue.textContent = length;
    generatePassword();
}

function changeLength(delta) {
    const newValue = parseInt(lengthSlider.value) + delta;
    if (newValue >= 4 && newValue <= 64) {
        lengthSlider.value = newValue;
        updateLengthDisplay();
    }
}

// ========== Mode Switching ==========
function switchMode(mode) {
    currentMode = mode;
    modeBtns.forEach(btn => {
        btn.classList.toggle('active', btn.dataset.mode === mode);
    });
    
    // Adjust options based on mode
    if (mode === 'pin') {
        lengthSlider.value = Math.min(lengthSlider.value, 10);
        uppercaseCheck.checked = false;
        lowercaseCheck.checked = false;
        numbersCheck.checked = true;
        symbolsCheck.checked = false;
        uppercaseCheck.disabled = true;
        lowercaseCheck.disabled = true;
        symbolsCheck.disabled = true;
        lengthSlider.max = 10;
    } else {
        uppercaseCheck.disabled = false;
        lowercaseCheck.disabled = false;
        symbolsCheck.disabled = false;
        lengthSlider.max = 64;
    }
    
    generatePassword();
}

// ========== Password Generation ==========
function generatePassword() {
    const length = parseInt(lengthSlider.value);
    let password = '';
    
    validateOptions();
    
    switch(currentMode) {
        case 'random':
            password = generateRandomPassword(length);
            break;
        case 'pronounceable':
            password = generatePronounceablePassword(length);
            break;
        case 'pin':
            password = generatePIN(length);
            break;
    }
    
    passwordInput.value = password;
    passwordInput.type = isPasswordVisible ? 'text' : 'password';
    updateStrengthIndicator(password);
    updatePasswordDetails(password);
}

function generateRandomPassword(length) {
    let charSet = buildCharSet();
    if (!charSet) return '';
    
    let password = '';
    
    // Ensure at least one character from each selected type
    const requiredChars = getRequiredChars();
    password = requiredChars.join('');
    
    // Fill the rest
    for (let i = password.length; i < length; i++) {
        password += charSet[Math.floor(Math.random() * charSet.length)];
    }
    
    return shuffleString(password);
}

function generatePronounceablePassword(length) {
    const vowels = CHAR_SETS.vowels;
    const consonants = CHAR_SETS.consonants;
    let password = '';
    let useVowel = Math.random() > 0.5;
    
    while (password.length < length) {
        if (useVowel) {
            password += vowels[Math.floor(Math.random() * vowels.length)];
        } else {
            password += consonants[Math.floor(Math.random() * consonants.length)];
            // Sometimes add double consonant
            if (Math.random() > 0.7 && password.length < length - 1) {
                password += consonants[Math.floor(Math.random() * consonants.length)];
            }
        }
        useVowel = !useVowel;
    }
    
    // Add numbers/symbols if selected
    if (numbersCheck.checked || symbolsCheck.checked) {
        const extraChars = buildCharSet().replace(/[a-zA-Z]/g, '');
        if (extraChars) {
            const pos = Math.floor(Math.random() * (password.length - 1)) + 1;
            password = password.substring(0, pos) + 
                      extraChars[Math.floor(Math.random() * extraChars.length)] + 
                      password.substring(pos);
        }
    }
    
    return password.substring(0, length);
}

function generatePIN(length) {
    return Array.from({length}, () => Math.floor(Math.random() * 10)).join('');
}

function buildCharSet() {
    let charSet = '';
    if (uppercaseCheck.checked) charSet += CHAR_SETS.uppercase;
    if (lowercaseCheck.checked) charSet += CHAR_SETS.lowercase;
    if (numbersCheck.checked) charSet += CHAR_SETS.numbers;
    if (symbolsCheck.checked) charSet += CHAR_SETS.symbols;
    
    if (similarCheck.checked) {
        CHAR_SETS.similar.split('').forEach(char => {
            charSet = charSet.replace(new RegExp(char, 'g'), '');
        });
    }
    
    if (ambiguousCheck.checked) {
        CHAR_SETS.ambiguous.split('').forEach(char => {
            charSet = charSet.replace(new RegExp('\\' + char, 'g'), '');
        });
    }
    
    return charSet;
}

function getRequiredChars() {
    const required = [];
    if (uppercaseCheck.checked) required.push(CHAR_SETS.uppercase[Math.floor(Math.random() * CHAR_SETS.uppercase.length)]);
    if (lowercaseCheck.checked) required.push(CHAR_SETS.lowercase[Math.floor(Math.random() * CHAR_SETS.lowercase.length)]);
    if (numbersCheck.checked) required.push(CHAR_SETS.numbers[Math.floor(Math.random() * CHAR_SETS.numbers.length)]);
    if (symbolsCheck.checked) required.push(CHAR_SETS.symbols[Math.floor(Math.random() * CHAR_SETS.symbols.length)]);
    return required;
}

function validateOptions() {
    if (!uppercaseCheck.checked && !lowercaseCheck.checked && 
        !numbersCheck.checked && !symbolsCheck.checked) {
        lowercaseCheck.checked = true;
    }
}

// ========== Password Strength ==========
function updateStrengthIndicator(password) {
    const length = password.length;
    const typesCount = [uppercaseCheck, lowercaseCheck, numbersCheck, symbolsCheck]
        .filter(check => check.checked).length;
    
    let score = 0;
    if (length >= 8) score++;
    if (length >= 12) score++;
    if (length >= 16) score++;
    if (length >= 20) score++;
    if (typesCount >= 2) score++;
    if (typesCount >= 3) score++;
    if (typesCount === 4) score++;
    
    // Check for mixed characters
    if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
    if (/[0-9]/.test(password) && /[a-zA-Z]/.test(password)) score++;
    if (/[^a-zA-Z0-9]/.test(password)) score++;
    
    let percentage, color, text;
    
    if (score <= 2) {
        percentage = '25%';
        color = '#ff4757';
        text = 'Weak';
    } else if (score <= 4) {
        percentage = '40%';
        color = '#ffa500';
        text = 'Fair';
    } else if (score <= 6) {
        percentage = '65%';
        color = '#2ed573';
        text = 'Strong';
    } else if (score <= 8) {
        percentage = '85%';
        color = '#1e90ff';
        text = 'Very Strong';
    } else {
        percentage = '100%';
        color = '#7c4dff';
        text = 'Excellent';
    }
    
    strengthIndicator.style.width = percentage;
    strengthIndicator.style.background = color;
    strengthText.textContent = text;
    strengthText.style.color = color;
    
    updateChecklist(password);
}

function updateChecklist(password) {
    const checks = {
        'check-length': password.length >= 8,
        'check-uppercase': /[A-Z]/.test(password),
        'check-lowercase': /[a-z]/.test(password),
        'check-numbers': /[0-9]/.test(password),
        'check-symbols': /[^a-zA-Z0-9]/.test(password)
    };
    
    Object.entries(checks).forEach(([id, passed]) => {
        const element = document.getElementById(id);
        const icon = element.querySelector('i');
        
        if (passed) {
            element.className = 'check-item pass';
            icon.className = 'fas fa-check-circle';
        } else {
            element.className = 'check-item fail';
            icon.className = 'fas fa-times-circle';
        }
    });
}

function updatePasswordDetails(password) {
    detailLength.textContent = password.length;
    
    // Calculate entropy
    let poolSize = 0;
    if (/[a-z]/.test(password)) poolSize += 26;
    if (/[A-Z]/.test(password)) poolSize += 26;
    if (/[0-9]/.test(password)) poolSize += 10;
    if (/[^a-zA-Z0-9]/.test(password)) poolSize += 32;
    
    const entropy = Math.floor(password.length * Math.log2(poolSize || 1));
    detailEntropy.textContent = `~${entropy} bits`;
    
    // Estimate crack time
    const guessesPerSecond = 1000000000000; // 1 trillion guesses/second
    const combinations = Math.pow(poolSize || 1, password.length);
    const secondsToCrack = combinations / guessesPerSecond;
    
    let crackTime;
    if (secondsToCrack < 60) crackTime = 'instantly';
    else if (secondsToCrack < 3600) crackTime = `${Math.floor(secondsToCrack / 60)} minutes`;
    else if (secondsToCrack < 86400) crackTime = `${Math.floor(secondsToCrack / 3600)} hours`;
    else if (secondsToCrack < 31536000) crackTime = `${Math.floor(secondsToCrack / 86400)} days`;
    else if (secondsToCrack < 31536000000) crackTime = `${Math.floor(secondsToCrack / 31536000)} years`;
    else crackTime = 'centuries';
    
    detailCrackTime.textContent = `~${crackTime}`;
}

// ========== Password Visibility ==========
function togglePasswordVisibility() {
    isPasswordVisible = !isPasswordVisible;
    passwordInput.type = isPasswordVisible ? 'text' : 'password';
    const icon = visibilityToggle.querySelector('i');
    icon.className = isPasswordVisible ? 'far fa-eye-slash' : 'far fa-eye';
}

// ========== Copy Password ==========
async function copyPassword() {
    if (!passwordInput.value) return;
    
    try {
        await navigator.clipboard.writeText(passwordInput.value);
        showToast('Copied to clipboard!');
        addToHistory(passwordInput.value);
    } catch (err) {
        passwordInput.select();
        document.execCommand('copy');
        showToast('Copied to clipboard!');
        addToHistory(passwordInput.value);
    }
}

// ========== Password History ==========
function addToHistory(password) {
    // Remove if exists
    passwordHistory = passwordHistory.filter(p => p !== password);
    
    // Add timestamp
    const entry = {
        password: password,
        timestamp: new Date().toISOString(),
        strength: strengthText.textContent
    };
    
    passwordHistory.unshift(entry);
    
    // Keep last 20
    if (passwordHistory.length > 20) {
        passwordHistory.pop();
    }
    
    localStorage.setItem('passwordHistory', JSON.stringify(passwordHistory));
    renderHistory();
}

function renderHistory() {
    historyList.innerHTML = '';
    historyCount.textContent = `${passwordHistory.length} passwords`;
    
    passwordHistory.forEach((entry, index) => {
        const div = document.createElement('div');
        div.className = 'history-item';
        
        const passwordSpan = document.createElement('span');
        passwordSpan.className = 'history-password';
        passwordSpan.textContent = entry.password;
        passwordSpan.title = `Generated: ${new Date(entry.timestamp).toLocaleString()}\nStrength: ${entry.strength}`;
        
        const actionsDiv = document.createElement('div');
        actionsDiv.className = 'history-actions';
        
        const copyBtn = document.createElement('button');
        copyBtn.innerHTML = '<i class="fas fa-copy"></i>';
        copyBtn.title = 'Copy';
        copyBtn.onclick = (e) => {
            e.stopPropagation();
            navigator.clipboard.writeText(entry.password);
            showToast('Copied to clipboard!');
        };
        
        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'delete';
        deleteBtn.innerHTML = '<i class="fas fa-trash"></i>';
        deleteBtn.title = 'Delete';
        deleteBtn.onclick = (e) => {
            e.stopPropagation();
            deleteHistoryItem(index);
        };
        
        actionsDiv.appendChild(copyBtn);
        actionsDiv.appendChild(deleteBtn);
        
        div.appendChild(passwordSpan);
        div.appendChild(actionsDiv);
        div.onclick = () => {
            passwordInput.value = entry.password;
            updateStrengthIndicator(entry.password);
            updatePasswordDetails(entry.password);
        };
        
        historyList.appendChild(div);
    });
}

function deleteHistoryItem(index) {
    passwordHistory.splice(index, 1);
    localStorage.setItem('passwordHistory', JSON.stringify(passwordHistory));
    renderHistory();
    showToast('Password removed from history');
}

function clearHistory() {
    if (passwordHistory.length === 0) return;
    
    if (confirm(`Delete all ${passwordHistory.length} saved passwords?`)) {
        passwordHistory = [];
        localStorage.removeItem('passwordHistory');
        renderHistory();
        showToast('History cleared!');
    }
}

// ========== Export/Import ==========
function exportPasswords() {
    if (passwordHistory.length === 0) {
        showToast('No passwords to export!');
        return;
    }
    
    const data = {
        exportDate: new Date().toISOString(),
        totalPasswords: passwordHistory.length,
        passwords: passwordHistory
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `passwords-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Passwords exported!');
}

function importPasswords(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const data = JSON.parse(e.target.result);
            if (data.passwords && Array.isArray(data.passwords)) {
                const newPasswords = data.passwords.filter(p => 
                    p.password && typeof p.password === 'string'
                );
                
                if (newPasswords.length === 0) {
                    throw new Error('No valid passwords found');
                }
                
                if (confirm(`Import ${newPasswords.length} passwords? This will add to your existing history.`)) {
                    newPasswords.forEach(p => {
                        passwordHistory = passwordHistory.filter(h => h.password !== p.password);
                        passwordHistory.unshift(p);
                    });
                    
                    passwordHistory = passwordHistory.slice(0, 20);
                    localStorage.setItem('passwordHistory', JSON.stringify(passwordHistory));
                    renderHistory();
                    showToast(`Imported ${newPasswords.length} passwords!`);
                }
            } else {
                throw new Error('Invalid format');
            }
        } catch (error) {
            showToast('Invalid file format!');
        }
    };
    reader.readAsText(file);
    event.target.value = '';
}

// ========== Utility Functions ==========
function shuffleString(str) {
    const arr = str.split('');
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr.join('');
}

function showToast(message) {
    toastMessage.textContent = message;
    toast.classList.add('show');
    
    clearTimeout(toast.timeout);
    toast.timeout = setTimeout(() => {
        toast.classList.remove('show');
    }, 2000);
}

// ========== Initialize App ==========
init();