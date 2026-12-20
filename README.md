# Phone-to-computer sharing web app

A Next.js App Router frontend for transferring selected files between a phone and a computer on the same Wi-Fi or hotspot.

## Run on your network

1. Start MongoDB and the API using the [API setup](../api/README.md).
2. In this folder, run `npm ci` and `npm run dev`.
3. On the computer, open `http://YOUR_COMPUTER_WIFI_IP:3000`. On Windows, use `ipconfig` to find the Wi-Fi adapter’s IPv4 address. Allow TCP port 3000 on your private network if your firewall blocks the phone.
4. Use the homepage QR code or open **Open desktop tab** for a dedicated receiver. Scan the code in the tab you want to receive files in.
5. On the phone, choose **Share media folder** and approve a folder in the system picker. Its photos, videos and audio appear on the computer automatically. Use **Choose files** for individual files or on devices whose picker lacks folder support.

The in-page camera on `/scan` requires HTTPS outside localhost. On a plain HTTP LAN address, use the phone’s Camera app, upload a QR image on `/scan`, or paste the pairing link there. Keep both tabs open while sharing. For same-network connections the app uses WebRTC host candidates. Networks that isolate connected devices can prevent a direct connection.

The browser download fallback accepts files up to 512 MB. For larger files, Chrome or Edge can write directly to disk when the File System Access API is available. The preview limit is 64 MB. Mobile browsers require the user to approve a folder or choose files before the website can access media from the phone.

## Configure and build

Copy `.env.example` to `.env.local` when you need to change the production URL or point the browser at a separate API origin. `NEXT_PUBLIC_SITE_URL` controls the canonical URL, sitemap and social metadata. The QR uses the current page origin. During local development, a loopback page such as `http://localhost:3000` uses the computer’s private IPv4 address when Next.js finds exactly one. If the computer has multiple private IPv4 addresses, open the desktop page using its Wi-Fi IP.

Next.js forwards browser requests for `/socket.io` to `http://127.0.0.1:4000/socket.io/` in development and production. Set `PAIRING_API_ORIGIN` before starting development or building if the API runs at another server-side address. An upstream reverse proxy can also forward that path to Express with WebSocket upgrades enabled. For browsers that connect to a separately hosted public API, set `NEXT_PUBLIC_API_URL` before building and allow the web origin in the API’s `WEB_ORIGINS`.

## Test with ngrok

1. Run `ngrok http 3000` to expose Next.js and get the HTTPS tunnel URL.
2. Set `NEXT_PUBLIC_SITE_URL` in this project to the exact HTTPS tunnel URL and include it in the API’s `WEB_ORIGINS`. Start or restart the API. In this project, run `npm run build` followed by `npm start` to serve a production build through the tunnel.
3. Open the same HTTPS tunnel URL on both devices. The QR code links to that host, and `/scan` can request camera access. If you see ngrok’s free-plan warning, select **Visit Site** to continue.

Keep both devices on the same Wi-Fi or hotspot. The tunnel carries web traffic and pairing signals. WebRTC still makes the file connection directly between browsers.

```sh
npm run lint
npm run typecheck
npm run build
npm start
```

The public landing page is pre-rendered, has canonical and social metadata, and appears in the sitemap. The scanner and share pages are marked `noindex`. The display name is defined in `src/lib/site.ts`.


## Sending by link or email, light and dark mode

The home page also lets people send files by link or email. These calls go to the API's `/api` routes (see the API README). Next.js forwards `/api` to `PAIRING_API_ORIGIN`, the same as `/socket.io`; if you set `NEXT_PUBLIC_API_URL` the browser calls that address directly, so add the website's address to the API's `WEB_ORIGINS`. Share links open at `/t/<id>`. The sign-in token and the light or dark choice are kept in the browser's local storage.
