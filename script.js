// Simple JavaScript for HAU MAPS functionality

document.addEventListener('DOMContentLoaded', function() {
    // Utilities: simple activity logger
    function loadActivity() {
        try {
            const raw = localStorage.getItem('hauActivity');
            return raw ? JSON.parse(raw) : [];
        } catch (e) {
            return [];
        }
    }
    function saveActivity(items) {
        try { localStorage.setItem('hauActivity', JSON.stringify(items)); } catch (e) {}
    }
    function logActivity(entry) {
        const items = loadActivity();
        items.push({ ...entry, ts: Date.now() });
        // keep last 50
        while (items.length > 50) items.shift();
        saveActivity(items);
    }
    function renderActivityPage() {
        const root = document.getElementById('activity-content');
        if (!root) return;
        const items = loadActivity().slice().reverse(); // newest first
        root.innerHTML = '';
        if (items.length === 0) {
            const empty = document.createElement('div');
            empty.className = 'empty-state';
            empty.innerHTML = '<i data-feather="activity"></i><p>No recent activity to show.</p>';
            root.appendChild(empty);
            if (window.feather) feather.replace();
            return;
        }
        const list = document.createElement('div');
        list.className = 'card list';
        items.forEach(it => {
            const li = document.createElement('div');
            li.className = 'list-item';
            const title = it.type === 'building' ? `Selected: ${it.name}` : (it.title || 'Activity');
            const when = new Date(it.ts);
            const meta = when.toLocaleString();
            li.innerHTML = `<i data-feather="map-pin"></i><div class="item-text"><div class="item-title">${title}</div><div class="item-meta">${meta}</div></div>`;
            list.appendChild(li);
        });
        root.appendChild(list);
        if (window.feather) feather.replace();
    }
    // Login page functionality
    const loginBtn = document.querySelector('.login-btn');
    if (loginBtn) {
        loginBtn.addEventListener('click', function(e) {
            e.preventDefault();
            const name = document.getElementById('name').value;
            const password = document.getElementById('password').value;
            
            if (name && password) {
                // Simple validation - in a real app, this would connect to a backend
                try { localStorage.setItem('hauUserName', name); } catch (e) {}
                alert('Login successful! Redirecting to home page...');
                window.location.href = 'home.html';
            } else {
                alert('Please fill in all fields');
            }
        });
    }
    
    // Home page functionality
    const hamburgerMenu = document.querySelector('.hamburger-menu');
    const sidebar = document.querySelector('.sidebar');
    const dropdownIconEl = document.querySelector('.dropdown-icon');
    
    function isMobile() {
        return window.matchMedia('(max-width: 768px)').matches;
    }
    function openSidebar() {
        if (sidebar && isMobile()) sidebar.classList.add('open');
    }
    function closeSidebar() {
        if (sidebar && isMobile()) sidebar.classList.remove('open');
    }
    
    if (hamburgerMenu && sidebar) {
        hamburgerMenu.addEventListener('click', function() {
            if (!isMobile()) return;
            sidebar.classList.toggle('open');
        });
    }
    if (dropdownIconEl) {
        dropdownIconEl.addEventListener('click', function() {
            // Fold the sidebar on mobile
            closeSidebar();
        });
    }
    
    // Populate user name on the home page
    const userNameEl = document.querySelector('.user-name');
    if (userNameEl) {
        try {
            const savedName = localStorage.getItem('hauUserName');
            if (savedName && savedName.trim() !== '') {
                userNameEl.textContent = savedName;
            }
        } catch (e) {}
    }
    
    // Navigation items click handlers
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
        // If it's an anchor with href, let it navigate normally
        if (item.tagName === 'A' && item.getAttribute('href')) return;
        item.addEventListener('click', function() {
            const text = this.querySelector('span').textContent;
            alert(`${text} clicked - This would navigate to the ${text} page`);
        });
    });
    
    // Sign out functionality
    const signOut = document.querySelector('.sign-out');
    if (signOut) {
        signOut.addEventListener('click', function() {
            if (confirm('Are you sure you want to sign out?')) {
                try { localStorage.removeItem('hauUserName'); } catch (e) {}
                window.location.href = 'index.html';
            }
        });
    }
    
    // Search functionality
    const searchInput = document.querySelector('.search-input');
    const searchTray = document.querySelector('.search-tray');
    const drawer = document.querySelector('.search-drawer');
    const backdrop = document.querySelector('.drawer-backdrop');
    const drawerSearchInput = document.querySelector('.drawer-search-input');
    function openDrawer() {
        if (drawer && backdrop) {
            drawer.classList.add('open');
            backdrop.classList.add('open');
            document.body.classList.add('drawer-open');
            if (drawerSearchInput) {
                setTimeout(() => drawerSearchInput.focus(), 150);
            }
        }
    }
    function closeDrawer() {
        if (drawer && backdrop) {
            drawer.classList.remove('open');
            backdrop.classList.remove('open');
            document.body.classList.remove('drawer-open');
        }
    }
    if (searchTray) {
        searchTray.addEventListener('click', openDrawer);
    }
    if (backdrop) {
        backdrop.addEventListener('click', closeDrawer);
    }
    if (searchInput) {
        searchInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                openDrawer();
            }
        });
        // Live filter as user types in the bottom search box
        searchInput.addEventListener('input', function() {
            openDrawer();
            if (drawerSearchInput) {
                drawerSearchInput.value = this.value;
            }
            filterBuildings(this.value);
        });
    }
    
    // FAB (Floating Action Button) functionality
    const fab = document.querySelector('.fab');
    if (fab) {
        fab.addEventListener('click', function() {
            alert('Navigation started! This would begin GPS navigation.');
        });
    }
    
    // Building click handlers for the map
    const buildings = document.querySelectorAll('.building');
    buildings.forEach(building => {
        building.addEventListener('click', function() {
            const buildingName = this.textContent;
            logActivity({ type: 'building', name: buildingName });
            openDirectionsToBuilding({ name: buildingName });
        });
    });

    // Sidebar building list -> open directions
    const buildingButtons = document.querySelectorAll('.building-item');
    buildingButtons.forEach(btn => {
        btn.addEventListener('click', function() {
            const name = this.getAttribute('data-name') || this.textContent;
            const lat = this.getAttribute('data-lat');
            const lng = this.getAttribute('data-lng');
            logActivity({ type: 'building', name, lat, lng });
            openDirectionsToBuilding({ name, lat, lng });
            closeDrawer();
        });
    });

    // Filter buildings utility
    function filterBuildings(query) {
        const q = (query || '').trim().toLowerCase();
        const items = document.querySelectorAll('.building-item');
        let anyVisible = false;
        items.forEach(btn => {
            const name = (btn.getAttribute('data-name') || btn.textContent || '').toLowerCase();
            const isMatch = q === '' || name.includes(q);
            btn.style.display = isMatch ? '' : 'none';
            if (isMatch) anyVisible = true;
        });

        const list = document.querySelector('.building-list');
        if (list) {
            let empty = list.querySelector('.no-results');
            if (!anyVisible) {
                if (!empty) {
                    empty = document.createElement('div');
                    empty.className = 'no-results';
                    empty.textContent = 'No matching buildings';
                    empty.style.color = '#ffffff';
                    empty.style.fontFamily = "'Poppins', sans-serif";
                    empty.style.fontWeight = '700';
                    empty.style.padding = '8px 0';
                    empty.style.gridColumn = '1 / -1';
                    list.appendChild(empty);
                }
            } else if (empty) {
                empty.remove();
            }
        }
    }

    // Live filter inside the drawer search field
    if (drawerSearchInput) {
        drawerSearchInput.addEventListener('input', function() {
            filterBuildings(this.value);
        });
    }

    function openDirectionsToBuilding(target) {
        const campusQuery = 'Holy Angel University, Angeles City, Philippines';
        const hasCoords = target.lat && target.lng && target.lat.trim() !== '' && target.lng.trim() !== '';

        const iframe = document.querySelector('.gmap-embed');
        if (!iframe) return;

        const showPlaceOnly = () => {
            if (hasCoords) {
                const z = 18;
                iframe.src = `https://www.google.com/maps?q=${encodeURIComponent(target.lat)},${encodeURIComponent(target.lng)}&z=${z}&output=embed`;
            } else {
                iframe.src = `https://www.google.com/maps?q=${encodeURIComponent(target.name + ' ' + campusQuery)}&output=embed`;
            }
        };

        const setDirections = (originLat, originLng) => {
            // Attempt to load walking directions inside the embed using saddr/daddr
            const dest = hasCoords ? `${target.lat},${target.lng}` : `${target.name} - ${campusQuery}`;
            const origin = `${originLat},${originLng}`;
            iframe.src = `https://www.google.com/maps?output=embed&saddr=${encodeURIComponent(origin)}&daddr=${encodeURIComponent(dest)}&dirflg=w`;
        };

        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                pos => {
                    const { latitude, longitude } = pos.coords;
                    setDirections(latitude, longitude);
                },
                () => {
                    // If the user denies location or it fails, just center the map on the destination
                    showPlaceOnly();
                },
                { enableHighAccuracy: true, timeout: 5000, maximumAge: 30000 }
            );
        } else {
            showPlaceOnly();
        }
    }
    
    // User location marker click
    const userLocation = document.querySelector('.user-location');
    if (userLocation) {
        userLocation.addEventListener('click', function() {
            alert('Current location: Chapel of the Holy Guardian Angel\nThis would show your current position details.');
        });
    }

    // If on Activity page, render the activity list
    renderActivityPage();
});
