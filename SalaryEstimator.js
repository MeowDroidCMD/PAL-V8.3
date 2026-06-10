document.addEventListener("DOMContentLoaded", initSalaryEstimator);

function initSalaryEstimator() {

    loadSettings();

    document
        .getElementById("calculateBtn")
        .addEventListener(
            "click",
            calculateSalary
        );

    document
        .getElementById("saveSettingsBtn")
        .addEventListener(
            "click",
            saveSettings
        );

    document
        .getElementById("periodType")
        .addEventListener(
            "change",
            updateAttendanceData
        );

    document
        .getElementById("useLogs")
        .addEventListener(
            "change",
            updateAttendanceData
        );

    updateAttendanceData();
}

/* =========================
   DATABASE
========================= */

function getDB() {

    return JSON.parse(
        localStorage.getItem("db")
    ) || {
        employees: []
    };
}

/* =========================
   SETTINGS
========================= */

function saveSettings() {

    const settings = {

        dailyRate:
            dailyRate.value,

        monthlySalary:
            monthlySalary.value,

        workingDays:
            workingDays.value,

        hoursPerDay:
            hoursPerDay.value,

        otCurrency:
            otCurrency.value,

        otRate:
            otRate.value

    };

    localStorage.setItem(
        "salarySettings",
        JSON.stringify(settings)
    );

    alert("Settings saved.");
}

function loadSettings() {

    const settings =
        JSON.parse(
            localStorage.getItem(
                "salarySettings"
            )
        );

    if (!settings) return;

    dailyRate.value =
        settings.dailyRate || "";

    monthlySalary.value =
        settings.monthlySalary || "";

    workingDays.value =
        settings.workingDays || 22;

    hoursPerDay.value =
        settings.hoursPerDay || 8;

    otCurrency.value =
        settings.otCurrency || "₱";

    otRate.value =
        settings.otRate || 84.30;
}

/* =========================
   ATTENDANCE DATA
========================= */

function updateAttendanceData() {

    const useLogs =
        document.getElementById(
            "useLogs"
        ).checked;

    if (!useLogs) {
        return;
    }

    const session =
    JSON.parse(
        localStorage.getItem(
            "loggedInUser"
        )
    );

if (!session) {

    alert(
        "Please login first."
    );

    window.location.href =
        "LogIn.html";

    return;
}

const employeeId =
    session.employeeId;

    const db = getDB();

    const employee =
        db.employees.find(
            e =>
                e.employeeId ===
                employeeId
        );

    if (!employee) return;

    const logs =
        filterLogsByPeriod(
            employee.logs
        );

    const daysRendered =
        logs.filter(
            l =>
                l.status ===
                    "Present" ||
                l.status === "Late"
        ).length;

    const overtimeHours =
        logs.reduce(
            (sum, log) =>
                sum +
                (log.overtime || 0),
            0
        );

    const totalHours =
        logs.reduce(
            (sum, log) =>
                sum +
                (log.hours || 0),
            0
        );

    document.getElementById(
        "daysRendered"
    ).value = daysRendered;

    document.getElementById(
        "otHours"
    ).value =
        overtimeHours.toFixed(2);

    document.getElementById(
        "totalHoursWorked"
    ).value =
        totalHours.toFixed(2);
}

/* =========================
   PAY PERIOD FILTER
========================= */

function filterLogsByPeriod(logs) {

    const period =
        document.getElementById(
            "periodType"
        ).value;

    const now = new Date();

    const year =
        now.getFullYear();

    const month =
        now.getMonth();

    return logs.filter(log => {

        const date =
            new Date(log.date);

        const sameMonth =
            date.getFullYear() ===
                year &&
            date.getMonth() ===
                month;

        if (!sameMonth)
            return false;

        const day =
            date.getDate();

        if (period === "month")
            return true;

        if (
            period === "cutoff1"
        ) {
            return day <= 15;
        }

        if (
            period === "cutoff2"
        ) {
            return day >= 16;
        }

        return true;
    });
}

/* =========================
   CALCULATE SALARY
========================= */

function calculateSalary() {

    const salaryMode =
        document.querySelector(
            'input[name="salaryMode"]:checked'
        ).value;

    const daily =
        Number(
            dailyRate.value || 0
        );

    const monthly =
        Number(
            monthlySalary.value || 0
        );

    const working =
        Number(
            workingDays.value || 22
        );

    const hoursDay =
        Number(
            hoursPerDay.value || 8
        );

    const days =
        Number(
            daysRendered.value || 0
        );

    const ot =
        Number(
            otHours.value || 0
        );

    let computedDaily =
        daily;

    if (
        salaryMode ===
        "monthly"
    ) {

        computedDaily =
            monthly / working;
    }

    const regularPay =
        computedDaily * days;

    const overtimeRate =
    Number(
        otRate.value || 0
    );

    const otPay =
    ot *
    overtimeRate;

    const additional =
        Number(
            allowances.value || 0
        ) +
        Number(
            bonuses.value || 0
        ) +
        Number(
            incentives.value || 0
        ) +
        Number(
            holidayPay.value || 0
        ) +
        Number(
            nightDifferential.value ||
                0
        );

    const deductions =
        Number(sss.value || 0) +
        Number(
            philhealth.value || 0
        ) +
        Number(
            pagibig.value || 0
        ) +
        Number(tax.value || 0) +
        Number(
            cashAdvance.value || 0
        ) +
        Number(
            loans.value || 0
        ) +
        Number(
            otherDeductions.value ||
                0
        );

    const gross =
        regularPay +
        otPay +
        additional;

    const net =
        gross - deductions;

    document.getElementById(
        "otPay"
    ).innerText =
        formatMoney(otPay);

    document.getElementById(
        "grossPay"
    ).innerText =
        formatMoney(gross);

    document.getElementById(
        "totalDeductions"
    ).innerText =
        formatMoney(
            deductions
        );

    document.getElementById(
        "netPay"
    ).innerText =
        formatMoney(net);

    document.getElementById(
    "regularPay"
).innerText =
    formatMoney(regularPay);
}

/* =========================
   MONEY FORMAT
========================= */

function formatMoney(amount) {

    return (
        "₱" +
        Number(amount).toLocaleString(
            "en-PH",
            {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            }
        )
    );
}
function displayLoggedInEmployee() {

    const session =
        JSON.parse(
            localStorage.getItem(
                "loggedInUser"
            )
        );

    if (!session) return;

    document.getElementById(
        "employeeInfo"
    ).innerText =

        session.employeeName +
        " (" +
        session.employeeId +
        ")";
}
function initSalaryEstimator() {

    displayLoggedInEmployee();

    loadSettings();

    displayLoggedInEmployee();

    loadSettings();

    document
        .getElementById("calculateBtn")
        .addEventListener(
            "click",
            calculateSalary
        );

    document
        .getElementById("saveSettingsBtn")
        .addEventListener(
            "click",
            saveSettings
        );

    document
        .getElementById("periodType")
        .addEventListener(
            "change",
            updateAttendanceData
        );

    document
        .getElementById("useLogs")
        .addEventListener(
            "change",
            updateAttendanceData
        );

    updateAttendanceData();
}
