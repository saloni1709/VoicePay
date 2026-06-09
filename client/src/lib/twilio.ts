
const accountSid = import.meta.env.VITE_TWILIO_ACCOUNT_SID || "";
const authToken = import.meta.env.VITE_TWILIO_AUTH_TOKEN || "";
const serviceSid = import.meta.env.VITE_TWILIO_SERVICE_SID || "";
const to = import.meta.env.VITE_TWILIO_PHONE_NUMBER || "";

export async function sendOTP(): Promise<boolean> {
    try {
        const channel = "sms";

        const url = `https://verify.twilio.com/v2/Services/${serviceSid}/Verifications`;
        const body = new URLSearchParams({
            To: to,
            Channel: channel,
        });

        const response = await fetch(url, {
            method: "POST",
            headers: {
                Authorization: "Basic " + btoa(`${accountSid}:${authToken}`),
                "Content-Type": "application/x-www-form-urlencoded",
            },
            body: body.toString(),
        });

        const data = await response.json();
        if (response.ok) {
            return true;
        }

        return false;

    } catch (_) {
        return false;
    }

}


export async function verifyOTP(code: string): Promise<boolean> {
    try {
        const response = await fetch(`https://verify.twilio.com/v2/Services/${serviceSid}/VerificationCheck`, {
            method: 'POST',
            headers: {
                'Authorization': 'Basic ' + btoa(`${accountSid}:${authToken}`),
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: new URLSearchParams({
                To: to,
                Code: code,
            }),
        });

        const data = await response.json();
        // Twilio returns status: 'approved' for correct OTP
        if (data.status && data.status === 'approved') {
            return true;
        }
        return false;
    } catch (error) {
        return false;
    }

}
