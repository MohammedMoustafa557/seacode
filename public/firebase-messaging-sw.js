// public/firebase-messaging-sw.js
importScripts('https://www.gstatic.com/firebasejs/9.0.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/9.0.0/firebase-messaging-compat.js');

const firebaseConfig = {
    apiKey: "AIzaSyBjKs012kkMbPY4P21RHZJuPk5Q3Ukro5w",
    authDomain: "seacode-87132.firebaseapp.com",
    projectId: "seacode-87132",
    storageBucket: "seacode-87132.firebasestorage.app",
    messagingSenderId: "159711239564",
    appId: "1:159711239564:web:39d64cf3d827d85914caa9"
};

firebase.initializeApp(firebaseConfig);
const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
    const notificationTitle = payload.notification.title;
    const notificationOptions = {
        body: payload.notification.body,
        icon: '/logo.png', // تأكد إن عندك لوجو بالاسم ده في الـ public
    };
    self.registration.showNotification(notificationTitle, notificationOptions);
});