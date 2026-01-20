
(function () {
    // --- Navigation Logic ---
    function getPageNumber(url) {
        if (url.includes('index.html') || url.endsWith('/')) return 1;
        const match = url.match(/page(\d+)\.html/);
        return match ? parseInt(match[1], 10) : null;
    }

    function getNextPage() {
        const current = window.location.pathname;
        const num = getPageNumber(current);
        if (num === null) return null;
        // Total pages assumed to be 10 based on file list, checking availability via fetch is robust but slow.
        // We will just increment. 404s will be handled.
        // Special case: index.html is page 1, so next is page 2.
        return `page${num + 1}.html`;
    }

    function getPrevPage() {
        const current = window.location.pathname;
        const num = getPageNumber(current);
        if (num === null || num <= 1) return null;
        if (num === 2) return 'index.html'; // Go back to index from page 2
        return `page${num - 1}.html`;
    }

    async function navigateTo(url, direction) {
        if (!url) return;

        const container = document.getElementById('slideContainer');
        if (!container) return; // safety

        // Animation Out
        container.classList.remove('slide-in');
        if (direction === 'next') {
            container.classList.add('slide-out-left');
        } else {
            container.classList.add('slide-out-right');
        }

        // Fetch and Replace
        try {
            // Wait for animation (600ms) - we can start fetching immediately though
            const [response] = await Promise.all([
                fetch(url),
                new Promise(resolve => setTimeout(resolve, 600))
            ]);

            if (!response.ok) throw new Error('Page not found');
            const text = await response.text();

            // Parser
            const parser = new DOMParser();
            const doc = parser.parseFromString(text, 'text/html');
            const newContent = doc.querySelector('.slide-container');
            const newTitle = doc.title;

            if (newContent) {
                // Replace Head (for styles)
                if (doc.head) {
                    document.head.innerHTML = doc.head.innerHTML;
                }

                // Replace Body
                document.body.innerHTML = '';
                document.body.appendChild(newContent);

                // Re-add the fullscreen button since we wiped the body
                addFullscreenButton();

                // Update URL
                window.history.pushState({}, newTitle, url);
                document.title = newTitle;

                // Animation In
                // The new content usually has 'transform: translateX(100%)' or similar in CSS
                // We need to force it to be in 'enter' state then slide in
                const newContainer = document.getElementById('slideContainer');

                // Force reflow
                newContainer.getBoundingClientRect();

                // Add slide-in class
                newContainer.classList.add('slide-in');
            }
        } catch (e) {
            console.error('Navigation failed', e);
            container.classList.remove('slide-out-left', 'slide-out-right');
            container.classList.add('slide-in'); // Reset
        }
    }

    // --- Event Listeners ---
    document.addEventListener('keydown', function (event) {
        if (event.key === 'ArrowRight') {
            const next = getNextPage();
            if (next) navigateTo(next, 'next');
        } else if (event.key === 'ArrowLeft') {
            const prev = getPrevPage();
            if (prev) navigateTo(prev, 'prev');
        }
    });

    // Handle back/forward browser buttons
    window.addEventListener('popstate', () => {
        location.reload(); // Simple fallback for browser history
    });

    // --- Fullscreen Logic ---
    function toggleFullscreen() {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen().catch(err => {
                console.error(`Error attempting to enable fullscreen: ${err.message}`);
            });
        } else {
            if (document.exitFullscreen) {
                document.exitFullscreen();
            }
        }
    }

    function addFullscreenButton() {
        // Check if button already exists
        if (document.getElementById('fs-toggle-btn')) return;

        const btn = document.createElement('button');
        btn.id = 'fs-toggle-btn';
        btn.innerHTML = '<i class="fa-solid fa-expand"></i>';
        btn.title = "Toggle Fullscreen";
        btn.style.cssText = `
            position: fixed;
            bottom: 20px;
            right: 20px;
            z-index: 9999;
            background: rgba(0, 0, 0, 0.5);
            color: white;
            border: none;
            border-radius: 50%;
            width: 50px;
            height: 50px;
            font-size: 20px;
            cursor: pointer;
            transition: background 0.3s, opacity 0.3s;
            display: flex;
            align-items: center;
            justify-content: center;
        `;

        btn.addEventListener('mouseenter', () => btn.style.background = 'rgba(0, 0, 0, 0.8)');
        btn.addEventListener('mouseleave', () => btn.style.background = 'rgba(0, 0, 0, 0.5)');
        btn.addEventListener('click', toggleFullscreen);

        document.body.appendChild(btn);

        // Update icon based on state
        document.addEventListener('fullscreenchange', () => {
            if (document.fullscreenElement) {
                btn.innerHTML = '<i class="fa-solid fa-compress"></i>';
                btn.style.opacity = '0'; // Hide when fullscreen
                // Show on hover area
                btn.addEventListener('mouseenter', () => btn.style.opacity = '1');
            } else {
                btn.innerHTML = '<i class="fa-solid fa-expand"></i>';
                btn.style.opacity = '1';
            }
        });

        // Ensure button is visible when moving mouse in fullscreen
        let timeout;
        document.addEventListener('mousemove', () => {
            if (document.fullscreenElement) {
                btn.style.opacity = '1';
                clearTimeout(timeout);
                timeout = setTimeout(() => {
                    btn.style.opacity = '0';
                }, 2000);
            }
        });
    }

    // Initialize
    window.addEventListener('load', () => {
        const container = document.getElementById('slideContainer');
        if (container) container.classList.add('slide-in');
        addFullscreenButton();
    });

    // If script is loaded dynamically or after load
    if (document.readyState === 'complete') {
        addFullscreenButton();
    }

})();
