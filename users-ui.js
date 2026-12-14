
"use strict";

(() => {

    if (!document.body.classList.contains("pct-user-page")) {
        return;
    }

    // SVG Icons
    const icons = {

        users: `
            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
            <circle cx="9" cy="7" r="4"/>
            <path d="M22 21v-2a4 4 0 0 0-3-3.87"/>
            <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
        `,

        admin: `
            <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z"/>
            <path d="m9 12 2 2 4-4"/>
        `,

        staff: `
            <circle cx="12" cy="8" r="4"/>
            <path d="M4 21v-2a8 8 0 0 1 16 0v2"/>
        `,

        executive: `
            <rect x="3" y="7" width="18" height="14" rx="2"/>
            <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
            <path d="M3 13h18"/>
        `,

        add: `
            <circle cx="9" cy="7" r="4"/>
            <path d="M2 21v-2a7 7 0 0 1 14 0v2"/>
            <path d="M19 8v6M16 11h6"/>
        `,

        search: `
            <circle cx="11" cy="11" r="7"/>
            <path d="m20 20-4-4"/>
        `,

        save: `
            <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h12l4 4v12a2 2 0 0 1-2 2z"/>
            <path d="M7 3v6h10V3"/>
            <path d="M7 21v-8h10v8"/>
        `,

        close: `
            <path d="m6 6 12 12M18 6 6 18"/>
        `,

        loading: `
            <path d="M21 12a9 9 0 1 1-9-9"/>
        `
    };

    function createIcon(name, className = "") {

        const svg = document.createElementNS(
            "http://www.w3.org/2000/svg",
            "svg"
        );

        svg.setAttribute("viewBox", "0 0 24 24");
        svg.setAttribute("width", "18");
        svg.setAttribute("height", "18");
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
    // Summary Card Icons
    // =================================

    const cardIcons = [
        ["totalUsers", "users"],
        ["totalAdmin", "admin"],
        ["totalStaff", "staff"],
        ["totalExecutive", "executive"]
    ];

    cardIcons.forEach(([id, iconName]) => {

        const number = document.getElementById(id);
        const card = number?.closest(".stat");

        if (!card || card.querySelector(".user-stat-icon")) {
            return;
        }

        const wrapper = document.createElement("span");

        wrapper.className = "user-stat-icon";

        wrapper.appendChild(
            createIcon(iconName)
        );

        card.prepend(wrapper);
    });

    // =================================
    // Button Icons
    // =================================

    function decorateButton(id, iconName, label) {

        const button = document.getElementById(id);

        if (!button) return;

        const text = document.createElement("span");

        text.className = "user-button-text";
        text.textContent = label;

        button.replaceChildren(
            createIcon(iconName, "user-button-icon"),
            text
        );
    }

    decorateButton(
        "addBtn",
        "add",
        "เพิ่มผู้ใช้งาน"
    );

    decorateButton(
        "saveBtn",
        "save",
        "บันทึกข้อมูล"
    );

    decorateButton(
        "cancelBtn",
        "close",
        "ยกเลิก"
    );

    // =================================
    // Search Icon
    // =================================

    const searchInput =
        document.getElementById("searchInput");

    if (
        searchInput &&
        !searchInput.closest(".user-search-wrapper")
    ) {

        const wrapper = document.createElement("div");

        wrapper.className = "user-search-wrapper";

        searchInput.before(wrapper);

        wrapper.append(
            createIcon("search"),
            searchInput
        );

        searchInput.setAttribute(
            "aria-label",
            "ค้นหาผู้ใช้งาน"
        );
    }

    // =================================
    // Save Button Loading
    // =================================

    const saveButton =
        document.getElementById("saveBtn");

    if (saveButton) {

        function updateLoading() {

            const busy = saveButton.disabled;

            saveButton.setAttribute(
                "aria-busy",
                String(busy)
            );

            decorateButton(
                "saveBtn",
                busy ? "loading" : "save",
                busy ? "กำลังบันทึก..." : "บันทึกข้อมูล"
            );
        }

        const observer = new MutationObserver(
            updateLoading
        );

        observer.observe(saveButton, {
            attributes: true,
            attributeFilter: ["disabled"]
        });

        updateLoading();
    }

})();
