// ==========================================
// 1. YAPILANDIRMA VE BAŞLATMA
// ==========================================
(function() {
    // EmailJS Public Key'in
    emailjs.init("1RVcMqgUPYYBEpmgJ"); 
})();

const SERVICE_ID = "service_ho6cnsk"; 
const TEMPLATE_ID = "template_intl84h"; 

// Sayfa yüklendiğinde işlemleri başlat
document.addEventListener("DOMContentLoaded", () => {
    // Eğer hatırlatıcı listesi olan bir sayfadaysak (home.html)
    if (document.getElementById("reminderList")) {
        // Not: Listeleme home.html içindeki loadReminders() ile yapılıyor.
        // Biz burada sadece arka planda zaman kontrolünü başlatıyoruz.
        setInterval(checkRemindersFromFirestore, 60000);
    }
});

// ==========================================
// 2. GİRİŞ VE ÇIKIŞ SİSTEMİ
// ==========================================

async function login() {
    const email = document.getElementById("email").value.trim();
    const pass = document.getElementById("password").value.trim();

    if (!email || !pass) {
        alert("Lütfen alanları doldurun!");
        return;
    }

    // Admin Kontrolü (Statik admin bilgisi)
    if (email === "admin@test.com" && pass === "admin123") {
        localStorage.setItem("loggedInUser", "admin");
        window.location.href = "admin.html";
        return;
    }

    try {
        // Firestore'dan kullanıcıyı sorgula
        const userRef = db.collection("users").where("email", "==", email).where("pass", "==", pass);
        const snapshot = await userRef.get();

        if (!snapshot.empty) {
            localStorage.setItem("loggedInUser", email);
            window.location.href = "home.html";
        } else {
            alert("Hatalı e-posta veya şifre!");
        }
    } catch (error) {
        console.error("Giriş hatası:", error);
        alert("Veritabanına bağlanılamadı.");
    }
}

function logout() {
    localStorage.removeItem("loggedInUser");
    window.location.href = "index.html";
}

// ==========================================
// 3. OTOMATİK E-POSTA VE KONTROL (BULUTTAN)
// ==========================================

async function checkRemindersFromFirestore() {
    const now = new Date();
    // Şu anki zamandan küçük olan ve henüz gönderilmemiş (pending) hatırlatıcıları bul
    try {
        const snapshot = await db.collection("reminders")
            .where("status", "==", "pending")
            .get();

        snapshot.forEach(async (doc) => {
            const data = doc.data();
            const rTime = new Date(data.time);

            if (rTime <= now) {
                // E-posta gönder
                sendEmail({
                    user: data.userEmail,
                    title: data.title,
                    time: data.time
                });

                // Durumu "sent" (gönderildi) olarak güncelle ki tekrar göndermesin
                await db.collection("reminders").doc(doc.id).update({
                    status: "sent"
                });
            }
        });
    } catch (error) {
        console.error("Kontrol hatası:", error);
    }
}

function sendEmail(reminder) {
    const templateParams = {
        to_email: reminder.user,
        reminder_title: reminder.title,
        reminder_time: new Date(reminder.time).toLocaleString('tr-TR')
    };

    emailjs.send(SERVICE_ID, TEMPLATE_ID, templateParams)
        .then(() => console.log("E-posta başarıyla gönderildi: " + reminder.title))
        .catch((err) => console.error("EmailJS Hatası: ", err));
}

// ==========================================
// 4. ŞİFREMİ UNUTTUM
// ==========================================

async function forgotPassword() {
    const email = prompt("E-posta adresinizi girin:");
    if (!email) return;

    try {
        const userRef = db.collection("users").where("email", "==", email);
        const snapshot = await userRef.get();

        if (!snapshot.empty) {
            const userData = snapshot.docs[0].data();
            const params = {
                to_email: userData.email,
                reminder_title: "Şifre Hatırlatma",
                reminder_time: "Kayıtlı Şifreniz: " + userData.pass
            };
            emailjs.send(SERVICE_ID, TEMPLATE_ID, params)
                .then(() => alert("Şifreniz e-posta adresinize gönderildi!"))
                .catch(() => alert("E-posta gönderiminde bir sorun oluştu."));
        } else {
            alert("Bu e-posta adresi sistemde kayıtlı değil.");
        }
    } catch (error) {
        alert("Bir hata oluştu.");
    }
}