
// ======================================
// SIARSIP - DEVELOPED BY IBNU
// SISTEM INFORMASI ARSIP SURAT
// ======================================

// LOGIN ADMIN
const ADMIN_USER = "admin";
const ADMIN_PASS = "admin123";

// DATABASE PENYIMPANAN DOKUMEN
let db;

const request = indexedDB.open("SIARSIP_DATABASE", 1);

request.onupgradeneeded = function(event) {
    db = event.target.result;

    if (!db.objectStoreNames.contains("surat")) {
        db.createObjectStore("surat", {
            keyPath: "id",
            autoIncrement: true
        });
    }
};

request.onsuccess = function(event) {
    db = event.target.result;
};

request.onerror = function() {
    alert("Database gagal dibuka. Periksa penyimpanan browser.");
};

// ======================================
// LOADING SCREEN
// ======================================

window.addEventListener("load", function() {
    setTimeout(() => {
        document.getElementById("loader").classList.add("hidden");
        document.getElementById("loginPage").classList.remove("hidden");
    }, 1800);
});

// ======================================
// LOGIN
// ======================================

document.getElementById("loginForm")
.addEventListener("submit", function(e) {
    e.preventDefault();

    const username = document.getElementById("username").value;
    const password = document.getElementById("password").value;

    if (username === ADMIN_USER && password === ADMIN_PASS) {
        document.getElementById("loginPage").classList.add("hidden");
        document.getElementById("app").classList.remove("hidden");

        document.getElementById("loginError").textContent = "";

        updateDashboard();
        renderTable("masuk");
        renderTable("keluar");
        renderRecent();
        updateDate();

    } else {
        document.getElementById("loginError").textContent =
            "Username atau password salah!";
    }
});

// ======================================
// LOGOUT
// ======================================

document.getElementById("logoutBtn")
.addEventListener("click", function() {
    if (confirm("Apakah Anda yakin ingin keluar?")) {
        document.getElementById("app").classList.add("hidden");
        document.getElementById("loginPage").classList.remove("hidden");

        document.getElementById("loginForm").reset();
    }
});

// ======================================
// NAVIGASI HALAMAN
// ======================================

document.querySelectorAll(".nav-btn").forEach(button => {
    button.addEventListener("click", function() {
        showPage(this.dataset.page);
    });
});

function showPage(page) {
    document.querySelectorAll(".page").forEach(section => {
        section.classList.add("hidden");
    });

    document.querySelectorAll(".nav-btn").forEach(button => {
        button.classList.remove("active");
    });

    document.getElementById(page + "Page").classList.remove("hidden");

    const activeButton = document.querySelector(
        `.nav-btn[data-page="${page}"]`
    );

    if (activeButton) activeButton.classList.add("active");

    const titles = {
        dashboard: "Dashboard",
        masuk: "Surat Masuk",
        keluar: "Surat Keluar"
    };

    document.getElementById("pageTitle").textContent = titles[page];

    if (page === "dashboard") {
        updateDashboard();
        renderRecent();
    } else {
        renderTable(page);
    }
}

// ======================================
// TANGGAL
// ======================================

function updateDate() {
    const now = new Date();

    document.getElementById("currentDate").textContent =
        now.toLocaleDateString("id-ID", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });
}

// ======================================
// FUNGSI DATABASE
// ======================================

function getAllLetters() {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction("surat", "readonly");
        const store = transaction.objectStore("surat");
        const result = store.getAll();

        result.onsuccess = () => resolve(result.result);
        result.onerror = () => reject(result.error);
    });
}

function saveLetter(data) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction("surat", "readwrite");

        transaction.objectStore("surat").add(data);

        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error);
    });
}

function deleteLetter(id) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction("surat", "readwrite");

        transaction.objectStore("surat").delete(Number(id));

        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
    });
}

// ======================================
// DASHBOARD
// ======================================

async function updateDashboard() {
    const letters = await getAllLetters();

    const masuk = letters.filter(item => item.type === "masuk");
    const keluar = letters.filter(item => item.type === "keluar");

    document.getElementById("totalMasuk").textContent = masuk.length;
    document.getElementById("totalKeluar").textContent = keluar.length;
    document.getElementById("totalArsip").textContent = letters.length;
}

// ======================================
// MODAL TAMBAH SURAT
// ======================================

function openModal(type) {
    document.getElementById("letterForm").reset();

    document.getElementById("letterType").value = type;

    document.getElementById("modalTitle").textContent =
        type === "masuk" ? "Tambah Surat Masuk" : "Tambah Surat Keluar";

    document.getElementById("partyLabel").textContent =
        type === "masuk" ? "Pengirim Surat" : "Tujuan Surat";

    document.getElementById("modal").classList.remove("hidden");
}

function closeModal() {
    document.getElementById("modal").classList.add("hidden");
}

// ======================================
// SIMPAN SURAT
// ======================================

document.getElementById("letterForm")
.addEventListener("submit", async function(e) {
    e.preventDefault();

    if (!db) {
        alert("Database belum siap. Silakan tunggu sebentar.");
        return;
    }

    const type = document.getElementById("letterType").value;
    const file = document.getElementById("fileInput").files[0];

    const data = {
        type: type,
        nomor: document.getElementById("nomor").value.trim(),
        pihak: document.getElementById("pihak").value.trim(),
        perihal: document.getElementById("perihal").value.trim(),
        tanggal: document.getElementById("tanggal").value,
        namaFile: file ? file.name : "",
        file: file || null,
        dibuat: new Date().toISOString()
    };

    if (!data.nomor || !data.pihak || !data.perihal || !data.tanggal) {
        alert("Mohon lengkapi seluruh informasi surat.");
        return;
    }

    try {
        await saveLetter(data);

        alert("Surat berhasil disimpan!");

        closeModal();

        updateDashboard();
        renderTable(type);
        renderRecent();

    } catch (error) {
        console.error(error);

        if (error.name === "QuotaExceededError") {
            alert("Penyimpanan browser tidak mencukupi. Kosongkan ruang penyimpanan.");
        } else {
            alert("Gagal menyimpan surat. Silakan coba kembali.");
        }
    }
});

// ======================================
// KEAMANAN TAMPILAN TEKS
// ======================================

function safeText(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

// ======================================
// TAMPILKAN TABEL SURAT
// ======================================

async function renderTable(type) {
    const letters = await getAllLetters();

    const searchId = type === "masuk"
        ? "searchMasuk" : "searchKeluar";

    const tableId = type === "masuk"
        ? "masukTable" : "keluarTable";

    const keyword = document.getElementById(searchId)
        .value.toLowerCase();

    const filtered = letters.filter(item =>
        item.type === type &&
        (
            item.nomor.toLowerCase().includes(keyword) ||
            item.perihal.toLowerCase().includes(keyword) ||
            item.pihak.toLowerCase().includes(keyword)
        )
    );

    const table = document.getElementById(tableId);

    if (filtered.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="7" class="empty">
                    Belum ada data surat.
                </td>
            </tr>
        `;
        return;
    }

    table.innerHTML = filtered.map((item, index) => `
        <tr>
            <td>${index + 1}</td>
            <td>${safeText(item.nomor)}</td>
            <td>${safeText(item.pihak)}</td>
            <td>${safeText(item.perihal)}</td>
            <td>${safeText(item.tanggal)}</td>
            <td>
                ${
                    item.file
                    ? `<button class="file-btn"
                        onclick="downloadFile(${item.id})">
                        ↓ Unduh
                       </button>`
                    : "Tidak ada file"
                }
            </td>
            <td>
                <button class="delete-btn"
                    onclick="removeLetter(${item.id})">
                    Hapus
                </button>
            </td>
        </tr>
    `).join("");
}

// ======================================
// UNDUH FILE SURAT
// ======================================

async function downloadFile(id) {
    const letters = await getAllLetters();

    const item = letters.find(letter => letter.id === Number(id));

    if (!item || !item.file) {
        alert("File tidak ditemukan.");
        return;
    }

    const url = URL.createObjectURL(item.file);
    const link = document.createElement("a");

    link.href = url;
    link.download = item.namaFile || "dokumen";

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ======================================
// HAPUS SURAT
// ======================================

async function removeLetter(id) {
    if (!confirm("Apakah Anda yakin ingin menghapus surat ini?")) {
        return;
    }

    try {
        const letters = await getAllLetters();
        const item = letters.find(letter => letter.id === Number(id));

        if (!item) return;

        const type = item.type;

        await deleteLetter(id);

        alert("Data surat berhasil dihapus.");

        updateDashboard();
        renderTable(type);
        renderRecent();

    } catch (error) {
        alert("Gagal menghapus data.");
    }
}

// ======================================
// ARSIP TERBARU DASHBOARD
// ======================================

async function renderRecent() {
    const letters = await getAllLetters();

    const latest = letters
        .sort((a, b) => new Date(b.dibuat) - new Date(a.dibuat))
        .slice(0, 5);

    const table = document.getElementById("recentTable");

    if (latest.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="5" class="empty">
                    Belum ada arsip yang tersimpan.
                </td>
            </tr>
        `;
        return;
    }

    table.innerHTML = latest.map((item, index) => `
        <tr>
            <td>${index + 1}</td>
            <td>${safeText(item.nomor)}</td>
            <td>${safeText(item.perihal)}</td>
            <td>
                <span class="type-badge">
                    ${item.type === "masuk" ? "Masuk" : "Keluar"}
                </span>
            </td>
            <td>${safeText(item.tanggal)}</td>
        </tr>
    `).join("");
}
