// data.js (server-enabled)
// Save this as data.js (replaces the previous client-only data.js)
// It will try server API on localhost:4000 (when developing locally) and fallback to localStorage.

const DEFAULT_DATA = {
    appName: "പുളിമുട്ടായി",
    aboutText: "We are Pulimuttayi, a collective of creative individuals dedicated to bringing traditional values into the modern digital era. Our group was formed with the vision of staying connected and creating meaningful experiences together.",
    footerText: "made by abhijith",
    members: []
};

const STORAGE_KEY = 'pulimuttayi_data_v3';
const API_BASE = (location.hostname === 'localhost' || location.hostname === '127.0.0.1') ? 'http://localhost:4000' : '';

export const DataManager = {
    async getData() {
        if (API_BASE) {
            try {
                const res = await fetch(API_BASE + '/api/data');
                if (res.ok) {
                    const j = await res.json();
                    if (j.ok && j.data) {
                        const merged = { ...DEFAULT_DATA, ...j.data };
                        localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
                        return merged;
                    }
                }
            } catch (e) {
                console.warn('Server not reachable, falling back to localStorage', e);
            }
        }
        try {
            const stored = localStorage.getItem(STORAGE_KEY);
            if (stored) return { ...DEFAULT_DATA, ...JSON.parse(stored) };
        } catch (e) {
            console.error('Error reading localStorage', e);
        }
        this.saveData(DEFAULT_DATA);
        return DEFAULT_DATA;
    },

    async saveData(data) {
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch(e){ console.warn('local save failed', e); }

        if (API_BASE) {
            try {
                const res = await fetch(API_BASE + '/api/data', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(data)
                });
                if (!res.ok) {
                    console.warn('Server save failed', await res.text());
                    return false;
                }
                const j = await res.json();
                return j.ok === true;
            } catch (e) {
                console.warn('Server save error', e);
                return false;
            }
        }
        return true;
    },

    async uploadFile(file) {
        if (API_BASE) {
            try {
                const form = new FormData();
                form.append('photo', file);
                const res = await fetch(API_BASE + '/api/upload', { method: 'POST', body: form });
                if (res.ok) {
                    const j = await res.json();
                    if (j.ok && j.url) return (API_BASE ? API_BASE + j.url : j.url);
                }
            } catch (e) {
                console.warn('server upload failed, fallback to base64', e);
            }
        }
        return await this.fileToBase64(file);
    },

    fileToBase64(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = (event) => {
                const img = new Image();
                img.src = event.target.result;
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    const MAX_WIDTH = 600;
                    const MAX_HEIGHT = 600;
                    let width = img.width;
                    let height = img.height;

                    if (width > height) {
                        if (width > MAX_WIDTH) {
                            height *= MAX_WIDTH / width;
                            width = MAX_WIDTH;
                        }
                    } else {
                        if (height > MAX_HEIGHT) {
                            width *= MAX_HEIGHT / height;
                            height = MAX_HEIGHT;
                        }
                    }

                    canvas.width = width;
                    canvas.height = height;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, width, height);

                    const dataUrl = canvas.toDataURL('image/jpeg', 0.7);
                    resolve(dataUrl);
                };
                img.onerror = (err) => reject(new Error("Invalid image file"));
            };
            reader.onerror = error => reject(error);
        });
    },

    getPlaceholderImage(name) {
        const initial = name ? name.charAt(0).toUpperCase() : '?';
        const canvas = document.createElement('canvas');
        canvas.width = 200;
        canvas.height = 200;
        const ctx = canvas.getContext('2d');

        const colors = ['#2c3e50', '#3498db', '#e74c3c', '#27ae60', '#8e44ad', '#f39c12'];
        const color = colors[(name.length || 0) % colors.length];

        ctx.fillStyle = color;
        ctx.fillRect(0, 0, 200, 200);

        ctx.fillStyle = 'rgba(255,255,255,0.1)';
        ctx.beginPath();
        ctx.arc(100, 180, 80, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 80px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(initial, 100, 100);

        return canvas.toDataURL();
    }
};
