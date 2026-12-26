# Twiggy Genie – Razorpay payment fix

## What was corrected

- The FastAPI payment endpoint returned `razorpay_key_id`, while the React checkout expected `key_id`. The backend now returns `key_id` and keeps the old field as a compatibility alias.
- The payment verification endpoint returns `payment_status`, while the React checkout checked only `status`. The checkout now accepts either response field.
- Added the missing Razorpay Python SDK dependency to `requirements.txt`.
- Added safe server-side logging for Razorpay order-creation failures.

## Setup on Windows PowerShell

1. Keep your existing project `.env` file in the project root. It must contain your own Razorpay credentials:

   ```env
   RAZORPAY_KEY_ID=rzp_test_...
   RAZORPAY_KEY_SECRET=...
   ```

   Use a matching test Key ID and test Secret from the same Razorpay account. Never put the Secret in frontend code.

2. Start the backend in PowerShell:

   ```powershell
   cd path\to\Twiggy-Genie
   py -m venv venv
   .\venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   uvicorn backend.app.main:app --reload --host 127.0.0.1 --port 8000
   ```

3. Start the frontend in a second PowerShell window:

   ```powershell
   cd path\to\Twiggy-Genie\frontend
   npm install
   npm run dev
   ```

4. Open `http://localhost:5173`, sign in, add an item to the cart, and test checkout using Razorpay test mode. The backend should be available at `http://127.0.0.1:8000/health` and API docs at `http://127.0.0.1:8000/docs`.

## Important

The distributable ZIP intentionally does not contain `.env`, `.git`, `venv`, or `node_modules`. Copy your own existing `.env` into the extracted project root; alternatively, copy `.env.example` to `.env` and fill in your credentials. Do not commit `.env` or share your Razorpay Secret.
