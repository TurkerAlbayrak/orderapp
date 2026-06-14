# OrderApp — Restoran Yönetim Sistemi

OrderApp, restoranların sipariş, masa, menü ve operasyon süreçlerini dijitalleştirmek için geliştirilmiş çok platformlu bir yönetim sistemidir. Tek bir backend üzerinden web admin paneli, mutfak ekranı (KDS) ve garson/mutfak mobil uygulaması birlikte çalışır; tüm veriler Socket.io ile gerçek zamanlı senkronize edilir.

---

## İçindekiler

- [Genel Bakış](#genel-bakış)
- [Mimari](#mimari)
- [Modüller](#modüller)
- [Ekran Görüntüleri](#ekran-görüntüleri)
- [Teknoloji Yığını](#teknoloji-yığını)
- [Kurulum](#kurulum)
- [Çalıştırma](#çalıştırma)
- [Demo Hesaplar](#demo-hesaplar)
- [API Referansı](#api-referansı)
- [Gerçek Zamanlı Olaylar](#gerçek-zamanlı-olaylar)
- [Ortam Değişkenleri](#ortam-değişkenleri)
- [Proje Yapısı](#proje-yapısı)
- [Gelecek Geliştirmeler](#gelecek-geliştirmeler)

---

## Genel Bakış

OrderApp; küçük restoranlardan çok şubeli işletmelere kadar ölçeklenebilir bir SaaS altyapısı hedefiyle tasarlanmıştır. Sistem şu bileşenlerden oluşur:

| Bileşen | Platform | Hedef Kullanıcı |
|---------|----------|-----------------|
| Web Admin Panel | Tarayıcı | Restoran sahibi, şube yöneticisi |
| Mutfak Ekranı (KDS) | Tarayıcı / tablet | Mutfak personeli |
| Mobil Uygulama | Android / iOS (Expo Go) | Garson, mutfak |
| Backend API | Node.js sunucu | Tüm istemciler |

Veritabanı olarak geliştirme aşamasında JSON dosya depolama (`backend/data/db.json`) kullanılmaktadır. İleride PostgreSQL veya Firestore gibi kalıcı bir veritabanına geçiş için yalnızca `backend/src/db.js` katmanının güncellenmesi yeterlidir.

---

## Mimari

```
                    ┌─────────────────────────────────────┐
                    │         Backend (Node.js)           │
                    │  Express + Socket.io + JWT + JSON   │
                    │         http://localhost:3001       │
                    └──────────────┬──────────────────────┘
                                   │
           ┌───────────────────────┼───────────────────────┐
           │                       │                       │
    ┌──────▼──────┐        ┌───────▼───────┐       ┌───────▼───────┐
    │  Web Panel  │        │  Mutfak KDS   │       │  Mobil App    │
    │ React+Vite  │        │  (Web içinde) │       │  Expo SDK 54  │
    │  :5173      │        │               │       │  Garson/Mutfak│
    └─────────────┘        └───────────────┘       └───────────────┘
```

**Veri akışı örneği:** Garson mobil uygulamadan sipariş oluşturur → Backend kaydeder → Socket.io ile mutfak ekranına ve web panele anında düşer → Mutfak durumu günceller → Garson "Hazır" bildirimini görür → Teslim edildiğinde masa "Temizleniyor" durumuna geçer.

---

## Modüller

### 1. Kimlik Doğrulama ve Rol Yönetimi

Sistem JWT tabanlı kimlik doğrulama ve rol bazlı erişim kontrolü (RBAC) kullanır.

| Rol | Yetkiler |
|-----|----------|
| **admin** | Tüm modüllere tam erişim |
| **manager** | Yönetim paneli, masa, menü, mutfak |
| **waiter** | Mobil uygulama: masa görüntüleme, sipariş, durum değiştirme |
| **kitchen** | Mobil ve web mutfak ekranı |

---

### 2. Masa Yönetimi

Restoran yöneticileri web panelden masaları yönetir; garsonlar mobil uygulamadan durum güncelleyebilir.

**Özellikler:**
- Masa ekleme, düzenleme, silme
- Masa numarası ve kapasite tanımlama (2, 4, 6, 8 kişilik)
- Durum takibi: `Boş`, `Dolu`, `Rezerve`, `Temizleniyor`
- Masa birleştirme (büyük gruplar için)
- QR kod ile müşteri menüsü (`/qr/b1?table=table-t1`)

**Garson mobil yetkisi:** Her masa kartındaki "Durum Değiştir" butonu ile anlık durum güncelleme.

---

### 3. Menü Yönetimi

Web panelden kategori ve ürün CRUD işlemleri yapılır.

**Ürün alanları:**
- İsim ve açıklama (Türkçe / İngilizce)
- Fiyat, hazırlama süresi
- Stok durumu (var / tükendi)
- İndirim yüzdesi
- Otomatik "Çok Satan" etiketi (teslim edilen siparişlere göre)

**Kategoriler:** İçecekler, Yemekler, Tatlılar (özelleştirilebilir)

---

### 4. Sipariş Sistemi (Garson Mobil)

Garson uygulaması restoran ortamına uygun, büyük butonlu ve hızlı bir arayüz sunar.

**Özellikler:**
- Masa seçimi ve kategoriye göre menü gezintisi
- Sepete ürün ekleme, adet ayarlama
- Sipariş notu (ör. "az pişmiş", "sos ayrı")
- Split bill: hesap numarası ile ayrı hesap
- Offline mod: internet kesildiğinde sipariş yerel kaydedilir, bağlantı gelince senkronize edilir
- Sipariş durumları: Alındı → Hazırlanıyor → Hazır → Teslim edildi

---

### 5. Mutfak Ekranı (Kitchen Display System)

Web paneldeki Mutfak sekmesi ve mobil mutfak görünümü gerçek zamanlı sipariş akışını gösterir.

**Özellikler:**
- Üç sütunlu Kanban: Yeni / Hazırlanıyor / Hazır
- Renk kodları: kırmızı (yeni), sarı (hazırlanıyor), yeşil (hazır)
- Sipariş süresi sayacı (15 dakikayı geçince uyarı rengi)
- Garson adı, masa numarası, ürün listesi ve notlar
- Tek tıkla durum ilerletme

---

### 6. Dashboard ve Analitik

Yönetici paneli operasyonel metrikleri görselleştirir.

**Metrikler:**
- Günlük ve haftalık gelir
- Aktif sipariş sayısı
- Masa doluluk oranı
- 7 günlük gelir grafiği
- Saatlik sipariş dağılımı
- En çok satan ürünler
- Garson performans raporu

---

### 7. QR Menü (Müşteri)

Masa QR kodu tarandığında herkese açık menü sayfası açılır. Müşteri kategorilere göre ürünleri, fiyatları ve indirimleri görür; dil seçimi (TR/EN) desteklenir.

```
http://localhost:5173/qr/b1?table=table-t1
```

---

## Ekran Görüntüleri

### Web Panel

#### Giriş Ekranı
![Web Giriş](docs/screenshots/web-login.png)

#### Dashboard
![Dashboard](docs/screenshots/web-dashboard.png)

#### Masa Yönetimi
![Masalar](docs/screenshots/web-tables.png)

#### Masa QR Kodu
![Masa QR](docs/screenshots/web-tables-qr.png)

#### Masa Ekleme
![Masa Ekle](docs/screenshots/web-tables-add.png)

#### Menü Yönetimi
![Menü](docs/screenshots/web-menu.png)

#### Ürün Ekleme Formu
![Ürün Ekle](docs/screenshots/web-menu-add.png)

#### Mutfak Ekranı (KDS)
![Mutfak](docs/screenshots/web-kitchen.png)

---

### Mobil Uygulama (Garson)

#### Giriş
![Mobil Giriş](docs/screenshots/mobile-login.png)

#### Masa Listesi
![Mobil Masalar](docs/screenshots/mobile-tables.png)

#### Sipariş — İçecekler
![Sipariş İçecekler](docs/screenshots/mobile-order-drinks.png)

#### Sipariş — Yemekler
![Sipariş Yemekler](docs/screenshots/mobile-order-meals.png)

#### Sipariş — Tatlılar
![Sipariş Tatlılar](docs/screenshots/mobile-order-desserts.png)

#### Sepet ve Sipariş Gönderme
![Sepet](docs/screenshots/mobile-order-cart.png)

#### Aktif Siparişler
![Aktif Siparişler](docs/screenshots/mobile-orders.png)

---

## Teknoloji Yığını

### Backend
| Teknoloji | Kullanım |
|-----------|----------|
| Node.js | Sunucu runtime |
| Express | REST API |
| Socket.io | Gerçek zamanlı iletişim |
| JSON Web Token (JWT) | Kimlik doğrulama |
| bcryptjs | Şifre hashleme |
| JSON dosya | Veritabanı (MVP) |

### Web
| Teknoloji | Kullanım |
|-----------|----------|
| React 18 | UI framework |
| Vite | Build aracı |
| Tailwind CSS | Stil |
| React Router | Sayfa yönlendirme |
| Recharts | Grafikler |
| Socket.io-client | Canlı güncellemeler |

### Mobil
| Teknoloji | Kullanım |
|-----------|----------|
| React Native | Mobil framework |
| Expo SDK 54 | Geliştirme platformu |
| Expo Router | Dosya tabanlı navigasyon |
| AsyncStorage | Token ve offline sipariş depolama |
| Socket.io-client | Canlı güncellemeler |

---

## Kurulum

### Gereksinimler

- Node.js 18 veya üzeri
- npm
- Expo Go uygulaması (mobil test için, SDK 54)
- Telefon ve bilgisayar aynı Wi-Fi ağında (mobil LAN modu)

### Adımlar

Proje kök dizinine gidin:

```bash
cd orderapp
```

Bağımlılıkları yükleyin:

```bash
npm run install:all
```

Demo kullanıcıları ve örnek verileri oluşturun:

```bash
npm run seed
```

Tüm demo hesapların şifresi: `password123`

---

## Çalıştırma

Sistemi çalıştırmak için üç ayrı terminal kullanın. Sıra önemlidir: önce backend, sonra web ve mobil.

### Terminal 1 — Backend

```bash
npm run dev:backend
```

Adres: `http://localhost:3001`

Backend başladığında terminalde hem `localhost` hem de LAN IP adresi görünür. Mobil uygulama LAN adresini kullanır.

### Terminal 2 — Web Panel

```bash
npm run dev:web
```

Adres: `http://localhost:5173`

### Terminal 3 — Mobil Uygulama

```bash
npm run dev:mobile
```

Expo Go ile QR kodu tarayın. Uygulama varsayılan olarak **8082** portunda ve **LAN modunda** başlar.

Alternatif olarak `mobile` klasöründen otomatik IP ayarlı script:

```powershell
cd mobile
.\start.ps1
```

### Mobil Bağlantı Notları

- Root dizinden `expo start` çalıştırmayın; yalnızca `npm run dev:mobile` kullanın.
- Fiziksel cihazda backend'e erişim için `mobile/.env` dosyasında PC IP adresiniz tanımlı olmalıdır:

```env
EXPO_PUBLIC_API_URL=http://192.168.x.x:3001/api
EXPO_PUBLIC_SOCKET_URL=http://192.168.x.x:3001
```

- Telefon ve bilgisayar aynı Wi-Fi ağında olmalıdır.
- Windows Güvenlik Duvarı'nda Node.js için özel ve genel ağ erişimine izin verin.

---

## Demo Hesaplar

| E-posta | Rol | Platform |
|---------|-----|----------|
| admin@restaurant.com | Admin | Web |
| manager@restaurant.com | Manager | Web |
| waiter@restaurant.com | Garson | Mobil |
| kitchen@restaurant.com | Mutfak | Mobil / Web KDS |

Şifre (tüm hesaplar): `password123`

---

## API Referansı

Temel URL: `http://localhost:3001/api`

Kimlik doğrulama gerektiren uç noktalar için header:

```
Authorization: Bearer <token>
```

| Method | Endpoint | Açıklama | Rol |
|--------|----------|----------|-----|
| POST | `/auth/login` | Giriş yap, token al | Herkese açık |
| GET | `/auth/me` | Oturum bilgisi | Tüm roller |
| GET | `/tables` | Masaları listele | Tüm roller |
| POST | `/tables` | Masa ekle | admin, manager |
| PUT | `/tables/:id` | Masa güncelle (durum dahil) | admin, manager, waiter |
| DELETE | `/tables/:id` | Masa sil | admin, manager |
| POST | `/tables/merge` | Masaları birleştir | admin, manager, waiter |
| GET | `/menu/categories` | Kategorileri listele | Tüm roller |
| POST | `/menu/categories` | Kategori ekle | admin, manager |
| GET | `/menu/items` | Ürünleri listele | Tüm roller |
| POST | `/menu/items` | Ürün ekle | admin, manager |
| PUT | `/menu/items/:id` | Ürün güncelle | admin, manager |
| DELETE | `/menu/items/:id` | Ürün sil | admin, manager |
| GET | `/orders` | Siparişleri listele | Tüm roller |
| POST | `/orders` | Sipariş oluştur | admin, manager, waiter |
| PATCH | `/orders/:id/status` | Sipariş durumu güncelle | Tüm roller |
| POST | `/orders/sync` | Offline siparişleri senkronize et | waiter |
| GET | `/analytics/dashboard` | Dashboard verileri | admin, manager |
| GET | `/menu/public/:branchId` | QR menü (herkese açık) | Herkese açık |

---

## Gerçek Zamanlı Olaylar

Socket.io üzerinden yayınlanan olaylar:

| Olay | Tetikleyici | Dinleyenler |
|------|-------------|-------------|
| `orders:new` | Yeni sipariş oluşturuldu | Mutfak, garson |
| `orders:updated` | Sipariş durumu değişti | Mutfak, garson, web |
| `tables:updated` | Masa durumu değişti | Garson, web |

İstemciler bağlandığında `join:branch` olayı ile şube odasına katılır.

---

## Ortam Değişkenleri

### Backend (`backend/`)

| Değişken | Varsayılan | Açıklama |
|----------|------------|----------|
| `PORT` | `3001` | API portu |
| `JWT_SECRET` | (geliştirme anahtarı) | Token imzalama |

### Web (`web/`)

| Değişken | Varsayılan | Açıklama |
|----------|------------|----------|
| `VITE_API_URL` | `http://localhost:3001/api` | API adresi |
| `VITE_SOCKET_URL` | `http://localhost:3001` | Socket.io adresi |

### Mobil (`mobile/.env`)

| Değişken | Açıklama |
|----------|----------|
| `EXPO_PUBLIC_API_URL` | Backend API (PC IP ile) |
| `EXPO_PUBLIC_SOCKET_URL` | Socket.io (PC IP ile) |

---

## Proje Yapısı

```
orderapp/
├── backend/
│   ├── data/
│   │   └── db.json              # JSON veritabanı
│   └── src/
│       ├── index.js             # Sunucu giriş noktası
│       ├── db.js                # Veri okuma/yazma katmanı
│       ├── seed.js              # Demo veri oluşturucu
│       ├── middleware/
│       │   └── auth.js          # JWT ve rol kontrolü
│       └── routes/
│           ├── auth.js
│           ├── tables.js
│           ├── menu.js
│           ├── orders.js
│           ├── analytics.js
│           └── favorites.js
├── web/
│   └── src/
│       ├── components/          # Layout, ortak bileşenler
│       ├── context/             # Auth context
│       ├── lib/                 # API ve socket istemcileri
│       └── pages/               # Dashboard, Masalar, Menü, Mutfak, Login
├── mobile/
│   ├── app/
│   │   ├── (waiter)/            # Garson ekranları
│   │   ├── (kitchen)/           # Mutfak ekranı
│   │   ├── login.jsx
│   │   └── index.jsx
│   ├── context/
│   ├── hooks/
│   ├── lib/
│   ├── .env                     # Mobil API adresleri
│   └── start.ps1                # Otomatik IP + LAN başlatma
├── docs/
│   └── screenshots/             # Uygulama ekran görüntüleri
├── package.json
└── README.md
```

---

## Gelecek Geliştirmeler

- PostgreSQL veya Supabase entegrasyonu
- Ödeme sistemi (nakit, kart, QR ödeme)
- PDF fiş / rapor export
- Çok şube (multi-branch) desteği
- Müşteri QR menüsünden doğrudan sipariş
- Push bildirimleri
- AI destekli satış tahmini ve yoğun saat analizi

---

## Lisans

Bu proje eğitim ve geliştirme amaçlıdır.
