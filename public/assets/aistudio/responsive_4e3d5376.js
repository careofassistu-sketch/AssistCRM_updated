// assets/responsive.js
// Sidebar drawer behavior for the mobile app-style layout. Safe to
// include on every page — if a page has no sidebar (simple "← Back"
// detail pages), the relevant elements just won't exist and this does
// nothing.
document.addEventListener('DOMContentLoaded', function () {
    var hamburger = document.getElementById('hamburgerBtn');
    var sidebar = document.getElementById('sidebar');
    var overlay = document.getElementById('sidebarOverlay');
    var closeBtn = document.getElementById('sidebarClose');

    if (!sidebar) return; // page has no sidebar — nothing to wire up

    function openSidebar() {
        sidebar.classList.add('open');
        if (overlay) overlay.classList.add('open');
    }
    function closeSidebar() {
        sidebar.classList.remove('open');
        if (overlay) overlay.classList.remove('open');
    }

    if (hamburger) hamburger.addEventListener('click', openSidebar);
    if (closeBtn) closeBtn.addEventListener('click', closeSidebar);
    if (overlay) overlay.addEventListener('click', closeSidebar);

    // Close the drawer after tapping a nav link, so navigating doesn't
    // leave it stuck open on the next page load's back-navigation, etc.
    sidebar.querySelectorAll('a').forEach(function (link) {
        link.addEventListener('click', closeSidebar);
    });
});
