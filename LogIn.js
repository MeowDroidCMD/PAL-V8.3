const ADMIN_EMAIL =
    "steven-john.techo@teradyne.com";

const ADMIN_ID =
    "809273";

function login() {
console.log("LOGIN CLICKED");
    const email =
        document
            .getElementById(
                "terEmail"
            )
            .value
            .trim()
            .toLowerCase();

    const employeeId =
        document
            .getElementById(
                "terIdNo"
            )
            .value
            .trim();

    const message =
        document.getElementById(
            "loginMessage"
        );

    message.innerText = "";

    /* CHECK #1 */

    if (
        !email.endsWith(
            "@teradyne.com"
        )
    ) {

        message.innerText =
            "Access Denied. Not a Teradyne employee.";

        return;
    }

    /* CHECK #2 */

    const employee =
        validEmployees.find(
            e =>
                e.email.toLowerCase() ===
                    email &&
                e.employeeId ===
                    employeeId
        );

    if (!employee) {

        message.innerText =
            "Employee not recognized.";

        return;
    }

    const isAdmin =

        employee.email ===
            ADMIN_EMAIL

        &&

        employee.employeeId ===
            ADMIN_ID;

    localStorage.setItem(

        "loggedInUser",

        JSON.stringify({
            

            email:
                employee.email,

            employeeId:
                employee.employeeId,

            employeeName:
                employee.employeeName,

            isAdmin

        })
    );

    document.getElementById(
    "loadingScreen"
).style.display = "flex";

console.log(
    "Loading screen shown"
);

    setTimeout(() => {

        window.location.href =
            "homepage.html";

    }, 2500);
}

document
    .getElementById("loginForm")
    .addEventListener(
        "submit",
        e => {

            e.preventDefault();

            login();
        }
    );
