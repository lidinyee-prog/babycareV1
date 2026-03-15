const STORAGE_KEY = 'baby_care_records';
let currentFilter = 'all';
let records = [];
let selectedDate = null;
let calendarShown = false;
let calendarYear, calendarMonth;
let selectedType = 'feeding';

function init() {
    loadRecords();
    renderCurrentDate();
    renderRecords();
    updateStats();
    setupEventListeners();
    
    var now = new Date();
    calendarYear = now.getFullYear();
    calendarMonth = now.getMonth();
}

function loadRecords() {
    try {
        var data = localStorage.getItem(STORAGE_KEY);
        records = data ? JSON.parse(data) : [];
    } catch(e) {
        records = [];
    }
}

function saveRecords() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
    } catch(e) {
        console.error('Save failed:', e);
    }
}

function renderCurrentDate() {
    var now = new Date();
    document.getElementById('currentDate').textContent = now.toLocaleDateString('zh-CN', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric', 
        weekday: 'long' 
    });
}

function formatTime(timestamp) {
    var date = new Date(timestamp);
    return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
}

function getDateKey(timestamp) {
    var date = new Date(timestamp);
    return date.getFullYear() + '-' + (date.getMonth() + 1) + '-' + date.getDate();
}

function renderRecords() {
    var listEl = document.getElementById('recordsList');
    var emptyEl = document.getElementById('emptyState');
    
    var filteredRecords = [];
    var targetDate = selectedDate;
    
    for (var i = 0; i < records.length; i++) {
        var recordDate = new Date(records[i].timestamp);
        var recordDateKey = getDateKey(records[i].timestamp);
        
        if (targetDate) {
            if (recordDateKey === targetDate) {
                if (currentFilter === 'all' || records[i].type === currentFilter) {
                    filteredRecords.push(records[i]);
                }
            }
        } else {
            if (currentFilter === 'all' || records[i].type === currentFilter) {
                filteredRecords.push(records[i]);
            }
        }
    }
    
    filteredRecords.sort(function(a, b) { return b.timestamp - a.timestamp; });
    
    if (filteredRecords.length === 0) {
        listEl.innerHTML = '<div class="empty-state" id="emptyState"><p>暂无记录</p><p>点击上方按钮记录</p></div>';
        return;
    }
    
    var html = '';
    for (var i = 0; i < filteredRecords.length; i++) {
        var record = filteredRecords[i];
        var idx = records.indexOf(record);
        var icon = record.type === 'feeding' ? '🍼' : '👶';
        var label = record.type === 'feeding' ? '喂奶' : '换尿布';
        var timeStr = selectedDate ? formatTime(record.timestamp) : formatFullTime(record.timestamp);
        html += '<div class="record-item" data-idx="' + idx + '">' +
            '<div class="record-left">' +
            '<div class="record-icon ' + record.type + '">' + icon + '</div>' +
            '<div class="record-info">' +
            '<span class="record-type">' + label + '</span>' +
            '<span class="record-time">' + timeStr + '</span>' +
            '</div></div>' +
            '<button class="record-delete" onclick="doDelete(' + idx + ')">✕</button></div>';
    }
    listEl.innerHTML = html;
}

function formatFullTime(timestamp) {
    var date = new Date(timestamp);
    var now = new Date();
    var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var recordDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    
    var timeStr = date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
    
    if (recordDate.getTime() === today.getTime()) {
        return '今天 ' + timeStr;
    } else if (recordDate.getTime() === today.getTime() - 86400000) {
        return '昨天 ' + timeStr;
    } else {
        return date.toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' }) + ' ' + timeStr;
    }
}

function addRecord(type) {
    var record = {
        type: type,
        timestamp: Date.now()
    };
    records.push(record);
    saveRecords();
    renderRecords();
    updateStats();
    renderCalendar();
    showToast(type === 'feeding' ? '🍼 已记录喂奶' : '👶 已记录换尿布');
}

function doDelete(index) {
    records.splice(index, 1);
    saveRecords();
    renderRecords();
    updateStats();
    renderCalendar();
}

function updateStats() {
    var today = new Date();
    today.setHours(0, 0, 0, 0);
    var todayTime = today.getTime();
    
    var feedingCount = 0;
    var diaperCount = 0;
    
    for (var i = 0; i < records.length; i++) {
        if (records[i].timestamp >= todayTime) {
            if (records[i].type === 'feeding') feedingCount++;
            if (records[i].type === 'diaper') diaperCount++;
        }
    }
    
    document.getElementById('feedingCount').innerText = feedingCount;
    document.getElementById('diaperCount').innerText = diaperCount;
}

function showToast(msg) {
    var toast = document.getElementById('toast');
    toast.innerText = msg;
    toast.style.display = 'block';
    setTimeout(function() {
        toast.style.display = 'none';
    }, 1200);
}

function toggleCalendar() {
    var container = document.getElementById('calendarContainer');
    calendarShown = !calendarShown;
    container.style.display = calendarShown ? 'block' : 'none';
    if (calendarShown) {
        renderCalendar();
    }
}

function renderCalendar() {
    var titleEl = document.getElementById('calTitle');
    var daysEl = document.getElementById('calendarDays');
    
    var monthNames = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'];
    titleEl.innerText = calendarYear + '年 ' + monthNames[calendarMonth];
    
    var firstDay = new Date(calendarYear, calendarMonth, 1).getDay();
    var daysInMonth = new Date(calendarYear, calendarMonth + 1, 0).getDate();
    var today = new Date();
    
    var dateRecords = {};
    for (var i = 0; i < records.length; i++) {
        var key = getDateKey(records[i].timestamp);
        if (!dateRecords[key]) {
            dateRecords[key] = { feeding: 0, diaper: 0 };
        }
        dateRecords[key][records[i].type]++;
    }
    
    var html = '';
    for (var i = 0; i < firstDay; i++) {
        html += '<span class="cal-day"></span>';
    }
    
    for (var d = 1; d <= daysInMonth; d++) {
        var dateKey = calendarYear + '-' + (calendarMonth + 1) + '-' + d;
        var isToday = today.getFullYear() === calendarYear && today.getMonth() === calendarMonth && today.getDate() === d;
        var isSelected = selectedDate === dateKey;
        var hasRecord = dateRecords[dateKey] !== undefined;
        var recordClass = '';
        
        if (hasRecord && dateRecords[dateKey].feeding > 0 && dateRecords[dateKey].diaper > 0) {
            recordClass = 'has-record';
        } else if (hasRecord && dateRecords[dateKey].feeding > 0) {
            recordClass = 'has-record feeding';
        } else if (hasRecord && dateRecords[dateKey].diaper > 0) {
            recordClass = 'has-record diaper';
        }
        
        var classes = 'cal-day';
        if (isToday) classes += ' today';
        if (isSelected) classes += ' selected';
        if (recordClass) classes += ' ' + recordClass;
        
        html += '<span class="' + classes + '" data-date="' + dateKey + '" onclick="selectDate(\'' + dateKey + '\')">' + d + '</span>';
    }
    
    daysEl.innerHTML = html;
}

function selectDate(dateKey) {
    if (selectedDate === dateKey) {
        selectedDate = null;
    } else {
        selectedDate = dateKey;
    }
    
    var dateHeader = document.getElementById('dateHeader');
    var dateHeaderText = document.getElementById('dateHeaderText');
    
    if (selectedDate) {
        var parts = selectedDate.split('-');
        dateHeaderText.innerText = parts[0] + '年' + parts[1] + '月' + parts[2] + '日';
        dateHeader.style.display = 'flex';
    } else {
        dateHeader.style.display = 'none';
    }
    
    renderCalendar();
    renderRecords();
}

function backToToday() {
    selectedDate = null;
    document.getElementById('dateHeader').style.display = 'none';
    
    var now = new Date();
    calendarYear = now.getFullYear();
    calendarMonth = now.getMonth();
    
    renderCalendar();
    renderRecords();
}

function changeMonth(delta) {
    calendarMonth += delta;
    if (calendarMonth > 11) {
        calendarMonth = 0;
        calendarYear++;
    } else if (calendarMonth < 0) {
        calendarMonth = 11;
        calendarYear--;
    }
    renderCalendar();
}

function setupEventListeners() {
    var feedingBtn = document.getElementById('feedingBtn');
    var diaperBtn = document.getElementById('diaperBtn');
    
    feedingBtn.onclick = function() {
        addRecord('feeding');
    };
    
    diaperBtn.onclick = function() {
        addRecord('diaper');
    };
    
    document.getElementById('addRecordBtn').onclick = openAddModal;
    document.getElementById('modalClose').onclick = closeAddModal;
    document.getElementById('btnCancel').onclick = closeAddModal;
    document.getElementById('modalOverlay').onclick = function(e) {
        if (e.target.id === 'modalOverlay') closeAddModal();
    };
    document.getElementById('btnConfirm').onclick = submitAddRecord;
    
    var typeBtns = document.querySelectorAll('.type-btn');
    for (var i = 0; i < typeBtns.length; i++) {
        typeBtns[i].onclick = function() {
            for (var j = 0; j < typeBtns.length; j++) {
                typeBtns[j].classList.remove('active');
            }
            this.classList.add('active');
            selectedType = this.getAttribute('data-type');
        };
    }
    
    document.getElementById('calendarToggle').onclick = toggleCalendar;
    document.getElementById('calPrev').onclick = function() { changeMonth(-1); };
    document.getElementById('calNext').onclick = function() { changeMonth(1); };
    document.getElementById('backToday').onclick = backToToday;
    
    var tabs = document.querySelectorAll('.tab');
    for (var i = 0; i < tabs.length; i++) {
        tabs[i].onclick = function() {
            for (var j = 0; j < tabs.length; j++) {
                tabs[j].classList.remove('active');
            }
            this.classList.add('active');
            currentFilter = this.getAttribute('data-type');
            renderRecords();
        };
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}

function openAddModal() {
    var today = new Date();
    var yyyy = today.getFullYear();
    var mm = today.getMonth() + 1;
    var dd = today.getDate();
    if (mm < 10) mm = '0' + mm;
    if (dd < 10) dd = '0' + dd;
    
    var dateInput = document.getElementById('recordDate');
    dateInput.value = yyyy + '-' + mm + '-' + dd;
    dateInput.max = yyyy + '-' + mm + '-' + dd;
    
    var now = new Date();
    var hh = now.getHours();
    var min = now.getMinutes();
    if (hh < 10) hh = '0' + hh;
    if (min < 10) min = '0' + min;
    document.getElementById('recordTime').value = hh + ':' + min;
    
    selectedType = 'feeding';
    var typeBtns = document.querySelectorAll('.type-btn');
    for (var i = 0; i < typeBtns.length; i++) {
        typeBtns[i].classList.remove('active');
        if (typeBtns[i].getAttribute('data-type') === 'feeding') {
            typeBtns[i].classList.add('active');
        }
    }
    
    document.getElementById('modalOverlay').style.display = 'flex';
}

function closeAddModal() {
    document.getElementById('modalOverlay').style.display = 'none';
}

function submitAddRecord() {
    var dateStr = document.getElementById('recordDate').value;
    var timeStr = document.getElementById('recordTime').value;
    
    if (!dateStr || !timeStr) {
        showToast('请选择日期和时间');
        return;
    }
    
    var dateParts = dateStr.split('-');
    var timeParts = timeStr.split(':');
    
    var timestamp = new Date(
        parseInt(dateParts[0]),
        parseInt(dateParts[1]) - 1,
        parseInt(dateParts[2]),
        parseInt(timeParts[0]),
        parseInt(timeParts[1])
    ).getTime();
    
    var record = {
        type: selectedType,
        timestamp: timestamp
    };
    
    records.push(record);
    saveRecords();
    renderRecords();
    updateStats();
    renderCalendar();
    closeAddModal();
    showToast(selectedType === 'feeding' ? '🍼 已补填喂奶' : '👶 已补填换尿布');
}
