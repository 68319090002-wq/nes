(() => {
  'use strict';
  // Central handling for protected API requests. Login/setup errors stay in the form.
  const originalFetch = window.fetch.bind(window);
  const entryPage = ['/', '/index.html'].includes(location.pathname);
  let redirecting = false;

  function dashboardVisible() {
    const dashboard = document.getElementById('dashboard-view');
    return !!dashboard && !dashboard.hidden;
  }

  function returnToLogin() {
    if (redirecting) return;
    redirecting = true;
    // Hide the old page immediately; navigation discards its rendered data.
    document.documentElement.style.setProperty('visibility', 'hidden', 'important');
    location.replace('/');
  }

  window.fetch = async function (input, options) {
    let protectedRequest = false;
    let isMe = false;
    try {
      const url = new URL(input instanceof Request ? input.url : input, location.href);
      isMe = url.pathname === '/api/auth/me';
      protectedRequest = url.origin === location.origin &&
        url.pathname.startsWith('/api/') &&
        (!url.pathname.startsWith('/api/auth/') || isMe);
    } catch (_) { /* Leave URL validation to fetch. */ }
    const wasDashboard = dashboardVisible();
    const response = await originalFetch(input, options);
    if (protectedRequest && response.status === 401 &&
      (!entryPage || !isMe || (wasDashboard && dashboardVisible()))) {
      returnToLogin();
    }
    return response;
  };

  const roles = { admin: 'ผู้ดูแลระบบ', staff: 'เจ้าหน้าที่ห้องพยาบาล', executive: 'ผู้บริหาร' };
  const menus = [
    ['index.html', 'dashboard', 'ภาพรวมคลังยา'],
    ['medicines.html', 'pill', 'จัดการข้อมูลยา'],
    ['stock-in.html', 'stock-in', 'รับยาเข้า'],
    ['stock-out.html', 'stock-out', 'เบิกจ่ายยา'],
    ['alerts.html', 'bell', 'แจ้งเตือนยา'],
    ['reports.html', 'report', 'รายงาน'],
    ['users.html', 'users', 'จัดการผู้ใช้งาน']
  ];

  // SVG Icons
  const icons = {
    dashboard: `
      <rect x="3" y="3" width="7" height="7" rx="1"/>
      <rect x="14" y="3" width="7" height="7" rx="1"/>
      <rect x="3" y="14" width="7" height="7" rx="1"/>
      <rect x="14" y="14" width="7" height="7" rx="1"/>
    `,

    pill: `
      <path d="M10.5 4.5a6.36 6.36 0 0 1 9 9l-6 6a6.36
      6.36 0 0 1-9-9z"/>
      <path d="m8.5 8.5 7 7"/>
    `,

    'stock-in': `
      <path d="M3 7h18v14H3z"/>
      <path d="M3 7l3-4h12l3 4"/>
      <path d="M12 10v8"/>
      <path d="m8 14 4 4 4-4"/>
    `,

    'stock-out': `
      <path d="M3 7h18v14H3z"/>
      <path d="M3 7l3-4h12l3 4"/>
      <path d="M12 18v-8"/>
      <path d="m8 14 4-4 4 4"/>
    `,

    bell: `
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18
      c0-2-3-2-3-9"/>
      <path d="M10 21h4"/>
      <path d="M3 3l2 2M21 3l-2 2"/>
    `,

    report: `
      <rect x="3" y="3" width="18" height="18" rx="2"/>
      <path d="M8 17v-5"/>
      <path d="M12 17V7"/>
      <path d="M16 17v-8"/>
    `,

    users: `
      <circle cx="9" cy="7" r="3"/>
      <path d="M3 21v-3a6 6 0 0 1 12 0v3"/>
      <path d="M16 4a3 3 0 0 1 0 6"/>
      <path d="M17 14a5 5 0 0 1 4 5v2"/>
    `,

    logout: `
      <path d="M10 17l5-5-5-5"/>
      <path d="M15 12H3"/>
      <path d="M14 3h7v18h-7"/>
    `,

    chevron: `
      <path d="m9 18 6-6-6-6"/>
    `
  };

  function createIcon(name) {
    const wrapper = document.createElement('span');

    wrapper.className = 'pct-icon';
    wrapper.setAttribute('aria-hidden', 'true');

    wrapper.innerHTML = `
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        width="24"
        height="24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
        focusable="false"
      >
        ${icons[name] || icons.dashboard}
      </svg>
    `;

    return wrapper;
  }

  function element(tag, className, value) {
    const node = document.createElement(tag);
    node.className = className;
    if (value !== undefined) node.textContent = value;
    return node;
  }
  // Locate the existing login and dashboard containers without changing
  // the form, input IDs, or original application event handlers.
  function setupLogin(sidebar) {
    if (!['/', '/index.html'].includes(location.pathname)) return null;
    const password = document.querySelector('input[type="password"]');
    if (!password) return null;
    let dashboard = sidebar.closest('.dashboard-layout') || sidebar.parentElement;
    if (!dashboard || dashboard.contains(password)) {
      dashboard = sidebar;
      while (dashboard.parentElement && !dashboard.parentElement.contains(password)) {
        dashboard = dashboard.parentElement;
      }
    }
    if (dashboard === sidebar || dashboard.contains(password)) return null;
    let login = password;
    while (login.parentElement && !login.parentElement.contains(dashboard)) {
      login = login.parentElement;
    }
    if (login === password || login.contains(sidebar)) return null;
    dashboard.classList.add('pct-dashboard-view');
    login.classList.add('pct-login-view');
    // Find the outermost two-column ancestor of the existing password form.
    // The login view itself may also be the original two-column card.
    function hideOldMark(panel) {
      const mark = [...panel.querySelectorAll('div,span,i')].find(n =>
        n.children.length === 0 && /^[+＋✚✙✛✜✝✞✟➕]$/.test(n.textContent.trim())
      ) || panel.querySelector('.login-logo, .login-icon, .brand-logo, .brand-icon, .logo');
      if (mark && !mark.querySelector('input,button,form') && mark.textContent.trim().length < 8) {
        mark.classList.add('pct-old-login-mark');
      }
    }
    function emblem(panel, large) {
      hideOldMark(panel);
      if (panel.querySelector('.pct-login-emblem')) return;
      const img = element('img', 'pct-login-emblem');
      img.src = '/images/pct-logo.png';
      img.alt = 'ตราวิทยาลัยเทคนิคเพชรบูรณ์';
      panel.prepend(img);
      if (large) img.after(element('div', 'pct-login-college', 'วิทยาลัยเทคนิคเพชรบูรณ์'));
    }
    let branch = password;
    let card = null, brandPanel = null, formPanel = null;
    while (branch.parentElement && login.contains(branch.parentElement)) {
      const parent = branch.parentElement;
      const children = [...parent.children].filter(n => !n.matches('script,style,template'));
      const preceding = children.slice(0, children.indexOf(branch));
      const other = preceding.find(n => !n.querySelector('input,form,select,textarea') && n.textContent.trim().length >= 25);
      if (other && children.length === 2) {
        card = parent; brandPanel = other; formPanel = branch;
      }
      if (parent === login) break;
      branch = parent;
    }
    if (card) {
      card.classList.add('pct-login-card', 'pct-two-panels');
      if (card === login) card.classList.add('pct-card-is-view');
      brandPanel.classList.add('pct-login-brand-panel');
      formPanel.classList.add('pct-login-form-panel');
      emblem(brandPanel, true);
      hideOldMark(formPanel);
    } else {
      const form = password.closest('form') || password.parentElement;
      form.classList.add('pct-login-form-panel', 'pct-login-single');
      emblem(form, true);
    }
    return { login, dashboard };
  }
  function init() {
    const sidebar = document.querySelector('.sidebar') || document.querySelector('aside');
    if (!sidebar || sidebar.querySelector('.pct-shell')) return;
    const loginViews = setupLogin(sidebar);
    const parent = sidebar.parentElement;
    const main = [...parent.children].find(node => node !== sidebar && (node.matches('main, .main, .main-content, .content-wrapper') || node.querySelector('main, .main, .main-content')));
    if (main) {
      document.documentElement.classList.add('pct-layout');
      parent.classList.add('pct-sidebar-parent');
      main.classList.add('pct-main');
    }
    const shell = element('div', 'pct-shell');
    const brand = element('div', 'pct-brand');
    const logo = element('img', 'pct-logo');
    logo.src = '/images/pct-logo.png';
    logo.alt = 'ตราวิทยาลัยเทคนิคเพชรบูรณ์';
    const brandCopy = element('div', 'pct-brand-copy');
    brandCopy.append(element('strong', '', 'วิทยาลัยเทคนิคเพชรบูรณ์'), element('small', '', 'ระบบจัดการคลังยา'));
    brand.append(logo, brandCopy);
    const nav = element('nav', 'pct-nav');
    nav.setAttribute('aria-label', 'เมนูหลัก');
    const current = location.pathname.split('/').pop() || 'index.html';
    const links = menus.map(([page, icon, label]) => {
      const a = element('a', 'pct-link');
      a.href = '/' + page;
      a.dataset.page = page;
      const symbol = createIcon(icon);

      const menuLabel = element(
        'span',
        'pct-link-label',
        label
      );

      const arrow = createIcon('chevron');
      arrow.classList.add('pct-menu-arrow');

      a.append(symbol, menuLabel, arrow);
      if (current === page) a.setAttribute('aria-current', 'page');
      a.hidden = true;
      nav.append(a);
      return a;
    });
    const footer = element('div', 'pct-footer');
    const account = element('div', 'pct-account');
    const avatar = element('div', 'pct-avatar', 'U');
    const copy = element('div', 'pct-user-copy');
    const name = element('strong', '', '');
    const role = element('small', '', '');
    copy.append(name, role);
    account.append(avatar, copy);
    const logout = element('button', 'pct-logout');

    logout.append(
      createIcon('logout'),
      element('span', '', 'ออกจากระบบ')
    );
    logout.type = 'button';
    const message = element('p', 'pct-error');
    message.setAttribute('role', 'status');
    account.hidden = true;
    logout.hidden = true;
    footer.append(account, logout, message);
    shell.append(brand, element('div', 'pct-menu-label', 'MAIN MENU'), nav, footer);
    sidebar.append(shell);
    sidebar.classList.add('pct-sidebar');
    let inFlight = false;
    let signedIn = false;
    let loggingOut = false;
    function setUser(user) {
      signedIn = !!user;
      if (loginViews) {
        document.documentElement.classList.toggle('pct-auth-user', signedIn);
        document.documentElement.classList.toggle('pct-auth-guest', !signedIn);
      }
      account.hidden = !user;
      logout.hidden = !user;
      links.forEach(a => {
        const page = a.dataset.page;
        a.hidden = !user || (page === 'users.html' && user.role !== 'admin') ||
          (['stock-in.html', 'stock-out.html'].includes(page) && !['admin', 'staff'].includes(user.role));
      });
      if (!user) return;
      name.textContent = user.full_name || user.fullName || user.username || 'ผู้ใช้งาน';
      role.textContent = roles[user.role] || user.role || '';
      avatar.textContent = Array.from(name.textContent.trim())[0]?.toUpperCase() || 'U';
    }
    async function refresh() {
      if (inFlight || loggingOut) return;
      inFlight = true;
      try {
        const response = await fetch('/api/auth/me', { credentials: 'same-origin', cache: 'no-store' });
        if (response.status === 401) { setUser(null); return; }
        if (!response.ok) throw new Error('HTTP ' + response.status);
        const data = await response.json();
        const user = data.user || data.data;
        if (!loggingOut) setUser(data.success !== false && user && user.role ? user : null);
        message.textContent = '';
      } catch (error) {
        if (loginViews && !signedIn) setUser(null);
        message.textContent = 'ไม่สามารถตรวจสอบบัญชีได้ กรุณาโหลดหน้าใหม่';
      } finally { inFlight = false; }
    }
    logout.addEventListener('click', async () => {
      logout.disabled = true;
      loggingOut = true;
      message.textContent = '';
      try {
        const response = await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
        if (!response.ok && response.status !== 401) throw new Error('HTTP ' + response.status);
        setUser(null);
        location.replace('/');
      } catch (error) {
        message.textContent = 'ออกจากระบบไม่สำเร็จ กรุณาลองใหม่';
        logout.disabled = false;
        loggingOut = false;
      }
    });
    // Support a login form that changes the session without navigating to a new page.
    document.addEventListener('submit', () => { if (!signedIn) { setTimeout(refresh, 700); setTimeout(refresh, 2000); setTimeout(refresh, 5000); } });
    document.addEventListener('click', () => { if (!signedIn) setTimeout(refresh, 1200); });
    if (loginViews) {
      const observer = new MutationObserver(() => { setTimeout(refresh, 50); });
      for (const view of [loginViews.login, loginViews.dashboard]) {
        observer.observe(view, { attributes: true, attributeFilter: ['hidden', 'class', 'style'] });
      }
    }
    // Check active sessions even when the page is left open.
    window.setInterval(() => {
      if (!entryPage || signedIn || dashboardVisible()) refresh();
    }, 5000);
    window.addEventListener('focus', refresh);
    window.addEventListener('pageshow', refresh);
    refresh();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
