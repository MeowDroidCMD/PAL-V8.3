console.log("SCRIPT LOADED");
document.addEventListener("DOMContentLoaded", init);
function init() {

    console.log("INIT RUNNING");

    setupPermissions();

    initDB();

    initEmployees();

    refreshUI();
}

let currentEmployeeId = null;
let editingRecordId = null;
let calendarDate = new Date();
console.log("init is:", init);

const session =
    JSON.parse(
        localStorage.getItem(
            "loggedInUser"
        )
    );

if (!session) {

    window.location.href =
        "LogIn.html";
}
function getCurrentEmployeeId() {

    const session =
        JSON.parse(
            localStorage.getItem(
                "loggedInUser"
            )
        );

    if (!session) return null;

    // Normal employees always see their own data
    if (!session.isAdmin) {
        return session.employeeId;
    }

    // Admin can switch employees
    return currentEmployeeId;
}

function displayCurrentUser() {

    const session =
        JSON.parse(
            localStorage.getItem(
                "loggedInUser"
            )
        );

    console.log(
        "displayCurrentUser() called"
    );

    console.log(session);

    const info =
        document.getElementById(
            "currentUserInfo"
        );

    if (!info) {
        console.error(
            "currentUserInfo element not found"
        );
        return;
    }

    info.innerText =
        "Currently Logged In As: " +
        session.email +
        " (" +
        session.employeeId +
        ")";
}

function logout() {

    localStorage.removeItem(
        "loggedInUser"
    );

    localStorage.removeItem(
        "selectedEmployee"
    );

    window.location.href =
        "LogIn.html";
}
function setupPermissions() {

    const session =
        JSON.parse(
            localStorage.getItem(
                "loggedInUser"
            )
        );

    if (!session) {

        window.location.href =
            "LogIn.html";

        return;
    }

    // Force employee to their own account
    if (session.isAdmin) {

    currentEmployeeId =
        localStorage.getItem(
            "selectedEmployee"
        ) ||
        session.employeeId;

} else {

    // Force employee to their own account
    currentEmployeeId =
        session.employeeId;

    // Remove any admin-selected employee
    localStorage.removeItem(
        "selectedEmployee"
    );
}

    if (session.isAdmin) {

        if (employeeSection)
            employeeSection.style.display =
                "block";

        if (currentUserSection)
            currentUserSection.style.display =
                "none";

    } else {

        if (employeeSection)
            employeeSection.style.display =
                "none";

        if (currentUserSection)
            currentUserSection.style.display =
                "block";

        displayCurrentUser();
    }
}
/* =========================
   SHIFT SCHEDULES
========================= */
const shiftSchedules = {
    A: {
        start: "06:00",
        end: "14:00"
    },

    B: {
        start: "14:00",
        end: "22:00"
    },

    C: {
        start: "22:00",
        end: "06:00"
    },

    Regular: {
        start: "08:00",
        end: "17:00"
    }
};


/* =========================
   DATABASE
========================= */
function getDB() {
    return JSON.parse(localStorage.getItem("db")) || {
        employees: []
    };
}

function saveDB(db) {
    localStorage.setItem("db", JSON.stringify(db));
}


/* =========================
   INITIALIZE DATABASE
========================= */
function initDB() {

    const db = getDB();

    const session =
        JSON.parse(
            localStorage.getItem(
                "loggedInUser"
            )
        );

    if (!session) {
        return;
    }

    let employee =
        db.employees.find(
            e =>
                e.employeeId ===
                session.employeeId
        );

    if (!employee) {

        employee = {

            employeeId:
                session.employeeId,

            employeeName:
                session.employeeName ||

                session.email,

            logs: []
        };

        db.employees.push(
            employee
        );

        saveDB(db);
    }

    currentEmployeeId =
        session.employeeId;

    migrateOldRecords();
}


/* =========================
   MIGRATE OLD RECORDS
========================= */
function migrateOldRecords() {

    const db = getDB();

    db.employees.forEach(emp => {

        emp.logs.forEach(log => {

            if (log.overtime === undefined) {
                log.overtime = calculateOvertime(
                    log.shift,
                    log.timeOut
                );
            }

            if (log.hours === undefined) {
                log.hours = Number(
                    calculateHours(
                        log.timeIn,
                        log.timeOut
                    )
                );
            }

            /* Add createdAt to old records */
            if (!log.createdAt) {
                log.createdAt =
                    new Date().toISOString();
            }

        });

    });

    saveDB(db);
}


function initEmployees() {

    const session =
        JSON.parse(
            localStorage.getItem(
                "loggedInUser"
            )
        );

    if (!session?.isAdmin) {
        return;
    }

    const db = getDB();

    const select =
        document.getElementById(
            "employeeSelect"
        );

    select.innerHTML = db.employees
        .map(emp => `
            <option value="${emp.employeeId}">
                ${emp.employeeId} - ${emp.employeeName}
            </option>
        `)
        .join("");

    select.value =
        currentEmployeeId;

    select.onchange = (e) => {

        currentEmployeeId =
            e.target.value;

        localStorage.setItem(
            "selectedEmployee",
            currentEmployeeId
        );

        refreshUI();
    };
}

/* =========================
   ADD EMPLOYEE
========================= */
function addEmployee() {

    const id = empId.value.trim();
    const name = empName.value.trim();

    if (!id || !name) {
        alert("Please enter Employee ID and Name.");
        return;
    }

    const db = getDB();
console.log(
    "Saving for employee:",
    currentEmployeeId
);

console.log(
    "Logged in session:",
    session
);
    const exists = db.employees.find(
        e => e.employeeId === id);

    if (exists) {
        alert("Employee ID already exists.");
        return;
    }

    db.employees.push({
        employeeId: id,
        employeeName: name,
        logs: []
    });

    saveDB(db);

    empId.value = "";
    empName.value = "";

    initEmployees();
}


/* =========================
   DELETE EMPLOYEE
========================= */
function deleteEmployee() {

    if (!confirm("Delete this employee?")) {
        return;
    }

    const db = getDB();

    db.employees = db.employees.filter(
        e => e.employeeId !== currentEmployeeId
    );

    currentEmployeeId =
        db.employees[0]?.employeeId || null;

    saveDB(db);

    initEmployees();
}


/* =========================
   TIME HELPERS
========================= */
function toMinutes(time) {

    if (!time) return 0;

    const [h, m] =
        time.split(":").map(Number);

    return (h * 60) + m;
}


/* =========================
   TOTAL HOURS
========================= */
function calculateHours(timeIn, timeOut) {

    if (!timeIn || !timeOut) {
        return 0;
    }

    let inMinutes =
        toMinutes(timeIn);

    let outMinutes =
        toMinutes(timeOut);

    /*
      Overnight support

      Example:
      22:00 → 08:00

      08:00 becomes 32:00
    */
    if (outMinutes < inMinutes) {
        outMinutes += 1440;
    }

    return (
        (outMinutes - inMinutes) / 60
    ).toFixed(2);
}


/* =========================
   OVERTIME CALCULATION
========================= */
function calculateOvertime(
    shift,
    timeOut
) {

    if (!timeOut) {
        return 0;
    }

    const schedule =
        shiftSchedules[shift];

    if (!schedule) {
        return 0;
    }

    let shiftStart =
        toMinutes(schedule.start);

    let shiftEnd =
        toMinutes(schedule.end);

    let outMinutes =
        toMinutes(timeOut);

    /*
      Overnight shifts

      Shift C:
      22:00 → 06:00
    */
    if (shiftEnd < shiftStart) {
        shiftEnd += 1440;

        if (outMinutes < shiftStart) {
            outMinutes += 1440;
        }
    }

    /*
      Ignore early arrivals.
      Only count time AFTER shift end.
    */
    const overtime =
        outMinutes - shiftEnd;

    return Number(
        Math.max(0, overtime / 60)
            .toFixed(2)
    );
}


/* =========================
   CREATE ATTENDANCE RECORD
========================= */
function createRecord() {

    const totalHours =
        Number(
            calculateHours(
                timeIn.value,
                timeOut.value
            )
        );

    const overtime =
        calculateOvertime(
            shift.value,
            timeOut.value
        );

 return {
    id: Date.now(),
    createdAt: new Date().toISOString(),
    date: date.value,
    status: status.value,
    shift: shift.value,
    timeIn: timeIn.value,
    timeOut: timeOut.value,
    hours: totalHours,
    overtime: overtime
};
}

/* =========================
   SAVE ATTENDANCE
========================= */
attendanceForm.onsubmit = e => {

    e.preventDefault();

 const db = getDB();

const session =
    JSON.parse(
        localStorage.getItem(
            "loggedInUser"
        )
    );

if (!session) {

    alert(
        "Please log in first."
    );

    return;
}

currentEmployeeId =
    session.employeeId;

console.log(
    "Saving for:",
    currentEmployeeId
);

console.log(
    "DB Employees:",
    db.employees
);

const emp =
    db.employees.find(
        e =>
            e.employeeId ===
            currentEmployeeId
    );

    if (!emp) {
        alert("No employee selected.");
        return;
    }

    const record = createRecord();
    
    const existingRecord = emp.logs.find(
    r =>
        r.date === record.date &&
        r.id !== editingRecordId
);

if (existingRecord) {
    alert(
        "Attendance already exists for this date."
    );
    return;
}

    /*
      Edit existing record
    */
    if (editingRecordId) {

        const index = emp.logs.findIndex(
            r => r.id === editingRecordId
        );

        if (index !== -1) {

            record.id = editingRecordId;

            emp.logs[index] = record;
        }

        editingRecordId = null;

    } else {

       const existing =
    emp.logs.find(
        r => r.date === record.date
    );

if(existing){
    alert("Attendance already exists for this date.");
    return;
}
        emp.logs.push(record);
    }

    saveDB(db);

    attendanceForm.reset();

    refreshUI();
};

console.log(
    "Render employee:",
    currentEmployeeId
);



/* =========================
   RENDER LOGS
========================= */
function render() {

    const db = getDB();
console.log(
    "DB Employees:",
    db.employees
);
    const emp = db.employees.find(
        e => e.employeeId === currentEmployeeId
    );

    attendanceList.innerHTML = "";

    if (!emp) {
        return;
    }

    /*
      Newest first
    */
    const logs = [...emp.logs].sort((a, b) => {

        return new Date(b.date) - new Date(a.date);

    });

    logs.forEach(renderLog);
}

console.log(
    "Logged in user:",
    JSON.parse(
        localStorage.getItem(
            "loggedInUser"
        )
    )
);


/* =========================
   SINGLE LOG RENDER
========================= */
function renderLog(record) {

    const li = document.createElement("li");

    li.innerHTML = `
        <strong>${record.date}</strong>
        &nbsp;|&nbsp;
        ${record.status}

        <br><br>

        Shift:
        ${record.shift}

        <br>

        In:
        ${record.timeIn || "-"}

        &nbsp;&nbsp;

        Out:
        ${record.timeOut || "-"}

        <br>

        Hours:
        ${(record.hours || 0).toFixed(2)}

        <br>

        OT:
        ${(record.overtime || 0).toFixed(2)} hrs

        <br><br>

        <button onclick="editRecord(${record.id})">
            Edit
        </button>

        <button onclick="deleteRecord(${record.id})">
            Delete
        </button>
    `;

    attendanceList.appendChild(li);
}


/* =========================
   SEARCH
========================= */
searchInput.oninput = e => {

    const query =
        e.target.value.toLowerCase();

    const db = getDB();
console.log(
    "DB Employees:",
    db.employees
);
    const emp = db.employees.find(
        e => e.employeeId === currentEmployeeId
    );

    attendanceList.innerHTML = "";

    if (!emp) {
        return;
    }

    const results = emp.logs.filter(log => {

        return (
            log.date.toLowerCase().includes(query) ||
            log.status.toLowerCase().includes(query) ||
            log.shift.toLowerCase().includes(query)
        );

    });

    /*
      Newest first
    */
    results
        .sort((a, b) => {

            return new Date(b.date) - new Date(a.date);

        })
        .forEach(renderLog);
};


/* =========================
   EDIT RECORD
========================= */
function editRecord(id) {

    const db = getDB();
console.log(
    "DB Employees:",
    db.employees
);
    const emp = db.employees.find(
        e => e.employeeId === currentEmployeeId
    );

    if (!emp) {
        return;
    }

    const record = emp.logs.find(
        r => r.id === id
    );

    if (!record) {
        return;
    }

    editingRecordId = id;

    editDate.value =
        record.date;

    editStatus.value =
        record.status;

    editShift.value =
        record.shift;

    editTimeIn.value =
        record.timeIn;

    editTimeOut.value =
        record.timeOut;

    editModal.style.display = "flex";
}


/* =========================
   SAVE EDIT
========================= */
function saveEdit() {

    const db = getDB();
console.log(
    "DB Employees:",
    db.employees
);
    const emp = db.employees.find(
        e => e.employeeId === currentEmployeeId
    );

    if (!emp) {
        return;
    }

    const index = emp.logs.findIndex(
        r => r.id === editingRecordId
    );

    if (index === -1) {
        return;
    }

    emp.logs[index] = {

        id: editingRecordId,

        date: editDate.value,

        status: editStatus.value,

        shift: editShift.value,

        timeIn: editTimeIn.value,

        timeOut: editTimeOut.value,

        hours: Number(
            calculateHours(
                editTimeIn.value,
                editTimeOut.value
            )
        ),

        overtime: calculateOvertime(
            editShift.value,
            editTimeOut.value
        )
    };

    saveDB(db);

    editingRecordId = null;

    closeModal();

    refreshUI();
}


/* =========================
   DELETE RECORD
========================= */
function deleteRecord(id) {

    if (!confirm(
        "Delete this attendance record?"
    )) {
        return;
    }

    const db = getDB();
console.log(
    "DB Employees:",
    db.employees
);
    const emp = db.employees.find(
        e => e.employeeId === currentEmployeeId
    );

    if (!emp) {
        return;
    }

    emp.logs = emp.logs.filter(
        record => record.id !== id
    );

    saveDB(db);

    refreshUI();
}

/* =========================
   DASHBOARD
========================= */
function updateDashboard() {

    const db = getDB();
console.log(
    "DB Employees:",
    db.employees
);
    const emp = db.employees.find(
        e => e.employeeId === currentEmployeeId
    );

    if (!emp) {
        return;
    }

    const logs = emp.logs;

    /* Basic Statistics */
    const present = logs.filter(
        log => log.status === "Present"
    ).length;

    const absent = logs.filter(
        log => log.status === "Absent"
    ).length;

    const late = logs.filter(
        log => log.status === "Late"
    ).length;

    const totalHoursWorked = logs.reduce(
    (sum, log) => sum + (log.hours || 0),
    0
);

document.getElementById("totalHours").innerText =
    totalHoursWorked.toFixed(2);

    totalPresent.innerText = present;

    totalAbsent.innerText = absent;

    totalLate.innerText = late;

    attendanceRate.innerText =
        (
            (present / (logs.length || 1)) * 100
        ).toFixed(1) + "%";


    /* =========================
       OVERTIME THIS MONTH
    ========================= */

    const currentYear =
        calendarDate.getFullYear();

    const currentMonth =
        calendarDate.getMonth();

    const monthlyLogs = logs.filter(log => {

    const [year, month] =
        log.date.split("-").map(Number);

    return (
        year === currentYear &&
        month === currentMonth + 1
    );

});

    const monthlyOT = monthlyLogs.reduce(
        (sum, log) => {

            return sum +
                (log.overtime || 0);

        },
        0
    );

    totalOvertime.innerText =
        monthlyOT.toFixed(2) + " hrs";


    /* =========================
       HIGHEST OVERTIME DAY
    ========================= */

    const overtimeLogs = logs.filter(
        log => (log.overtime || 0) > 0
    );

    if (overtimeLogs.length > 0) {

        const highest = overtimeLogs.reduce(
            (max, current) => {

                return (
                    current.overtime >
                    max.overtime
                )
                    ? current
                    : max;

            }
        );

        highestOTDay.innerText =
            highest.date;

        highestOTHours.innerText =
            highest.overtime.toFixed(2) +
            " hrs";

    } else {

        highestOTDay.innerText =
            "No overtime yet";

        highestOTHours.innerText =
            "0 hrs";
    }
}


/* =========================
   CALENDAR
========================= */
function renderCharts() {

    const db = getDB();
console.log(
    "DB Employees:",
    db.employees
);
    const emp = db.employees.find(
        e => e.employeeId === currentEmployeeId
    );

    charts.innerHTML = "";

    if (!emp) {
        return;
    }

    const year =
        calendarDate.getFullYear();

    const month =
        calendarDate.getMonth();

    const monthNames = [
        "January",
        "February",
        "March",
        "April",
        "May",
        "June",
        "July",
        "August",
        "September",
        "October",
        "November",
        "December"
    ];


    /* =========================
       HEADER
    ========================= */

   const header = document.createElement("div");

header.style.gridColumn = "span 7";
header.style.textAlign = "center";
header.style.fontWeight = "bold";
header.style.marginBottom = "10px";

header.innerHTML = `
    <button id="prevBtn">◀</button>

    <span style="margin:0 10px;">
        ${monthNames[month]} ${year}
    </span>

    <button id="nextBtn">▶</button>
`;

charts.appendChild(header);

document.getElementById("prevBtn").onclick = () => {
    calendarDate.setMonth(calendarDate.getMonth() - 1);
    refreshUI();
};

document.getElementById("nextBtn").onclick = () => {
    calendarDate.setMonth(calendarDate.getMonth() + 1);
    refreshUI();
};


    /* =========================
       DAYS
    ========================= */

    const lastDay =
        new Date(
            year,
            month + 1,
            0
        ).getDate();

    const today =
        new Date();

    const todayStr = `
        ${today.getFullYear()}-${
            String(
                today.getMonth() + 1
            ).padStart(2, "0")
        }-${
            String(
                today.getDate()
            ).padStart(2, "0")
        }
    `.replace(/\s/g, "");


    for (
        let day = 1;
        day <= lastDay;
        day++
    ) {

        const dateStr = `
            ${year}-${
                String(month + 1)
                    .padStart(2, "0")
            }-${
                String(day)
                    .padStart(2, "0")
            }
        `.replace(/\s/g, "");

        const log = emp.logs.find(
            l => l.date === dateStr
        );

        const div =
            document.createElement("div");

        div.className =
            "calendar-day";

        div.innerText = day;


        /* TODAY */
        if (
            dateStr === todayStr
        ) {

            div.style.boxShadow =
                "0 0 0 2px white";
        }


        /* STATUS COLORS */
        if (log) {

            if (
                log.status === "Present"
            ) {

                div.classList.add(
                    "present"
                );
            }

            if (
                log.status === "Late"
            ) {

                div.classList.add(
                    "late"
                );
            }

            if (
                log.status === "Absent"
            ) {

                div.classList.add(
                    "absent"
                );
            }


            /* =========================
               PURPLE OT BORDER
            ========================= */

            if (
                (log.overtime || 0) > 0
            ) {

                div.classList.add(
                    "overtime-day"
                );
            }
        }

        charts.appendChild(div);
    }
}

/* =========================
   MODAL
========================= */
function closeModal() {

    editingRecordId = null;

    editModal.style.display =
        "none";
}
function getEmployeeLogs(employeeId) {

    const db = getDB();
console.log(
    "DB Employees:",
    db.employees
);
    const emp = db.employees.find(
        e => e.employeeId === employeeId
    );

    return emp
        ? emp.logs
        : [];
}
console.log(
    "Before refreshUI:",
    currentEmployeeId
);

function refreshUI() {
     const session =
        JSON.parse(
            localStorage.getItem(
                "loggedInUser"
            )
        );

    if (
        session &&
        !session.isAdmin
    ) {
        currentEmployeeId =
            session.employeeId;
    }
    render();
    updateDashboard();
    renderCharts();

}
console.log("CALLING INIT MANUALLY");
init();
