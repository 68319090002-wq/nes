
"use strict";

(() => {

    const shell = document.getElementById("auth-shell");

    if (!shell || shell.dataset.loginUiReady) return;

    shell.dataset.loginUiReady = "true";

    // =================================
    // SVG ICONS
    // =================================

    const icons = {

        user: `
            <circle cx="12" cy="8" r="4"/>
            <path d="M4 21v-2a8 8 0 0 1 16 0v2"/>
        `,

        lock: `
            <rect x="4" y="10" width="16" height="11" rx="2"/>
            <path d="M8 10V7a4 4 0 0 1 8 0v3"/>
        `,

        eye: `
            <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7z"/>
            <circle cx="12" cy="12" r="3"/>
        `,

        eyeOff: `
            <path d="m3 3 18 18"/>
            <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"/>
            <path d="M9 5.4A11 11 0 0 1 12 5c6 0 10 7 10 7a18 18 0 0 1-3 3.7"/>
            <path d="M6 6C3 8 2 12 2 12s4 7 10 7a11 11 0 0 0 4-.8"/>
        `,

        login: `
            <path d="M14 3h5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-5"/>
            <path d="m10 17 5-5-5-5"/>
            <path d="M15 12H3"/>
        `,

        shield: `
            <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z"/>
            <path d="m9 12 2 2 4-4"/>
        `,

        check: `
            <path d="m5 12 4 4L19 6"/>
        `,

        loading: `
            <path d="M21 12a9 9 0 1 1-9-9"/>
        `,

        add: `
            <circle cx="9" cy="7" r="4"/>
            <path d="M2 21v-2a7 7 0 0 1 14 0v2"/>
            <path d="M19 8v6M16 11h6"/>
        `
    };

    function createIcon(name, className = "") {

        const svg = document.createElementNS(
            "http://www.w3.org/2000/svg",
            "svg"
        );

        svg.setAttribute("viewBox", "0 0 24 24");
        svg.setAttribute("width", "20");
        svg.setAttribute("height", "20");
        svg.setAttribute("fill", "none");
        svg.setAttribute("stroke", "currentColor");
        svg.setAttribute("stroke-width", "1.8");
        svg.setAttribute("stroke-linecap", "round");
        svg.setAttribute("stroke-linejoin", "round");
        svg.setAttribute("aria-hidden", "true");

        if (className) {
            svg.setAttribute("class", className);
        }

        svg.innerHTML = icons[name] || "";

        return svg;
    }

    // =================================
    // COLLEGE BRAND
    // =================================

    const brandSubtitle =
        shell.querySelector(".brand-subtitle");

    if (brandSubtitle) {

        const collegeName = document.createElement("p");

        collegeName.className = "auth-college-name";
        collegeName.textContent =
            "วิทยาลัยเทคนิคเพชรบูรณ์";

        const english = document.createElement("p");

        english.className = "auth-college-english";
        english.textContent =
            "PHETCHABUN TECHNICAL COLLEGE";

        brandSubtitle.before(collegeName, english);
    }

    // =================================
    // FEATURE ICONS
    // =================================

    shell.querySelectorAll(".brand-features > div")
        .forEach(item => {

            const label = item.textContent
                .replace(/^\s*✓\s*/, "")
                .trim();

            const wrapper =
                document.createElement("span");

            wrapper.className = "auth-feature-icon";

            wrapper.appendChild(
                createIcon("check")
            );

            const text = document.createElement("span");

            text.textContent = label;

            item.replaceChildren(wrapper, text);
        });

    // =================================
    // FORM HEADER ICONS
    // =================================

    const loginIcon =
        shell.querySelector("#login-view .form-icon");

    const setupIcon =
        shell.querySelector("#setup-view .form-icon");

    if (loginIcon) {
        loginIcon.replaceChildren(createIcon("lock"));
    }

    if (setupIcon) {
        setupIcon.replaceChildren(createIcon("shield"));
    }

    // =================================
    // INPUT ICONS AND PASSWORD TOGGLE
    // =================================

    function decorateInput(id, iconName, password = false) {

        const input = document.getElementById(id);

        if (!input) return;

        if (input.closest(".auth-input-wrapper")) return;

        const wrapper = document.createElement("div");

        wrapper.className = password
            ? "auth-input-wrapper auth-password-wrapper"
            : "auth-input-wrapper";

        input.before(wrapper);

        wrapper.append(
            createIcon(iconName, "auth-input-icon"),
            input
        );

        if (!password) return;

        const toggle = document.createElement("button");

        toggle.type = "button";
        toggle.className = "password-toggle";

        function updateToggle() {

            const visible = input.type === "text";

            const label = visible
                ? "ซ่อนรหัสผ่าน"
                : "แสดงรหัสผ่าน";

            toggle.setAttribute("aria-label", label);
            toggle.setAttribute("title", label);
            toggle.setAttribute("aria-controls", input.id);

            toggle.replaceChildren(
                createIcon(visible ? "eyeOff" : "eye")
            );
        }

        toggle.addEventListener("click", () => {

            input.type = input.type === "password"
                ? "text"
                : "password";

            updateToggle();
        });

        // ซ่อนรหัสผ่านเมื่อส่งฟอร์ม

        input.form?.addEventListener("submit", () => {
            input.type = "password";
            updateToggle();
        });

        // คืนสถานะเมื่อ Reset ฟอร์ม

        input.form?.addEventListener("reset", () => {
            input.type = "password";
            updateToggle();
        });

        updateToggle();

        wrapper.appendChild(toggle);
    }

    decorateInput("login-username", "user");
    decorateInput("login-password", "lock", true);

    decorateInput("setup-name", "user");
    decorateInput("setup-username", "user");
    decorateInput("setup-password", "lock", true);
    decorateInput("confirm-password", "lock", true);

    // =================================
    // SUBMIT BUTTON LOADING
    // =================================

    function decorateSubmit(formId, iconName, label, loadingLabel) {

        const form = document.getElementById(formId);

        if (!form) return;

        const button = form.querySelector(
            'button[type="submit"]'
        );

        if (!button) return;

        function renderButton() {

            const busy = button.disabled;

            button.setAttribute(
                "aria-busy",
                String(busy)
            );

            const text = document.createElement("span");

            text.textContent = busy
                ? loadingLabel
                : label;

            button.replaceChildren(
                createIcon(busy ? "loading" : iconName),
                text
            );
        }

        const observer = new MutationObserver(
            renderButton
        );

        observer.observe(button, {
            attributes: true,
            attributeFilter: ["disabled"]
        });

        renderButton();
    }

    decorateSubmit(
        "login-form",
        "login",
        "เข้าสู่ระบบ",
        "กำลังเข้าสู่ระบบ..."
    );

    decorateSubmit(
        "setup-form",
        "add",
        "สร้างบัญชีผู้ดูแลระบบ",
        "กำลังสร้างบัญชี..."
    );

    // =================================
    // SECURITY NOTE
    // =================================

    const loginForm =
        document.getElementById("login-form");

    if (loginForm) {

        const note = document.createElement("p");

        note.className = "security-note";

        const text = document.createElement("span");

        text.textContent =
            "สำหรับผู้ที่ได้รับอนุญาตให้เข้าถึงระบบ";

        note.append(
            createIcon("shield"),
            text
        );

        loginForm.after(note);
    }

    // =================================
    // INITIAL LOADING
    // =================================

    const loading =
        document.getElementById("loading-view");

    if (loading) {

        const spinner = document.createElement("span");

        spinner.className = "auth-spinner";
        spinner.setAttribute("aria-hidden", "true");

        loading.prepend(spinner);
    }

})();
