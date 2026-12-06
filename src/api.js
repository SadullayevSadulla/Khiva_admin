import axios from "axios";

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL,
    timeout: 10000,
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
}, (error) => {
    return Promise.reject(error);
});

const rawApi = axios.create({
    baseURL: import.meta.env.VITE_API_URL,
    timeout: 10000,
});

let loggingOut = false;

export function forceLogout() {
    if (loggingOut) return;
    loggingOut = true;
    localStorage.removeItem('token');
    if (window.location.pathname !== '/login') {
        window.location.replace('/login');
    } else {
        loggingOut = false;
    }
}

let sessionCheck = null;

const norm = (value) => (value == null ? '' : String(value).toLowerCase());

function tokenPayload(token) {
    try {
        const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
        return JSON.parse(decodeURIComponent(escape(atob(part))));
    } catch {
        return null;
    }
}

function findList(body, depth = 0) {
    if (Array.isArray(body)) return body;
    if (!body || typeof body !== 'object' || depth > 3) return null;
    for (const key of ['data', 'admins', 'items', 'rows', 'results', 'list']) {
        if (key in body) {
            const list = findList(body[key], depth + 1);
            if (list) return list;
        }
    }
    return Object.values(body).find(Array.isArray) || null;
}

async function isStillListed(token, profile) {
    const ids = new Set();
    const emails = new Set();
    const collect = (source) => {
        if (!source || typeof source !== 'object') return;
        const id = norm(source.id ?? source._id ?? source.sub ?? source.userId ?? source.adminId);
        const email = norm(source.email);
        if (id) ids.add(id);
        if (email) emails.add(email);
    };
    collect(tokenPayload(token));
    collect(profile);
    if (!ids.size && !emails.size) return null;

    const matches = (admin) => {
        const id = norm(admin?.id ?? admin?._id);
        const email = norm(admin?.email);
        return Boolean((id && ids.has(id)) || (email && emails.has(email)));
    };

    let firstId;
    for (let page = 1; page <= 20; page += 1) {
        let list;
        try {
            const res = await rawApi.get('/api/admin', {
                headers: { Authorization: `Bearer ${token}` },
                params: page > 1 ? { page } : undefined,
            });
            list = findList(res.data);
        } catch {
            return null;
        }
        if (!list) return null;
        if (page === 1) {
            if (list.length === 0) return null;
            firstId = list[0]?.id ?? list[0]?._id;
        } else if (list.length === 0 || (list[0]?.id ?? list[0]?._id) === firstId) {
            break; // keyingi sahifa yo'q (yoki server sahifalamaydi)
        }
        if (list.some(matches)) return true;
    }
    return false;
}

const seenKey = (token) => `admin-seen:${token.slice(-24)}`;

export function checkSession() {
    const token = localStorage.getItem('token');
    if (!token) return Promise.resolve(false);
    if (sessionCheck) return sessionCheck;

    sessionCheck = (async () => {
        let profile;
        try {
            const res = await rawApi.get('/api/profile', { headers: { Authorization: `Bearer ${token}` } });
            profile = res.data?.user || res.data?.data || res.data?.profile || res.data;
        } catch (error) {
            const status = error.response?.status;
            if (status === 401 || status === 403 || status === 404) forceLogout();
            return false; // tarmoq xatosida chiqarib yubormaymiz
        }

        const listed = await isStillListed(token, profile);
        if (listed === true) {
            localStorage.setItem(seenKey(token), '1');
        } else if (listed === false && localStorage.getItem(seenKey(token))) {
            forceLogout();
            return false;
        }
        return true;
    })().finally(() => {
        sessionCheck = null;
    });

    return sessionCheck;
}

const isLoginRequest = (config) => /\/login\b/i.test(config?.url || '');

api.interceptors.response.use(
    (response) => response,
    (error) => {
        const status = error.response?.status;
        if ((status === 401 || status === 403) && !isLoginRequest(error.config) && localStorage.getItem('token')) {
            checkSession();
        }
        return Promise.reject(error);
    }
);

export const API_URL = import.meta.env.VITE_API_URL || 'https://api.atr.uz';

export const fileUrl = (path) => {
    if (!path || path === 'string') return '';
    if (/^(https?:|data:|blob:)/i.test(path)) return path;
    if (path.startsWith('//')) return `${window.location.protocol}${path}`;
    return `${API_URL.replace(/\/$/, '')}${path.startsWith('/') ? '' : '/'}${path}`;
};

export default api;