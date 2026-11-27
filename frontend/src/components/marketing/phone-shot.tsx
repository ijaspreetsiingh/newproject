import { LockScreen, Notification, Phone, Stage, WALLPAPER } from "@/stageshow/kit";
import { MessageCircle, Plane } from "lucide-react";

import "./phone-shot.css";

// The mobile story: an iPhone lock screen with the two notifications a travel
// agent actually gets — a booking won and a client reply — cropped at the
// stage's foot, the way a product page shows a device.

export function PhoneShot() {
  return (
    <Stage width={440} height={560} className="ps-shot" accent="#0071e3" fill>
      {() => (
        <Phone className="ps-frame" width={356} dark wallpaper={WALLPAPER} time="9:41">
          <LockScreen
            date="Tuesday, November 25"
            time="9:41"
            size="satellite"
            stack="top"
            controls={false}
          >
            <Notification
              icon={
                <span className="ps-app">
                  <Plane size={18} strokeWidth={2.2} />
                </span>
              }
              title="Booking won"
              body="Tushar Mohan confirmed Manali Honeymoon · ₹1,45,000"
              time="now"
            />
            <Notification
              icon={
                <span className="ps-app ps-app--chat">
                  <MessageCircle size={18} strokeWidth={2.2} />
                </span>
              }
              title="Priya Sharma"
              body="Opened the Bali quotation. Reply with the hotel options?"
              time="2m"
            />
          </LockScreen>
        </Phone>
      )}
    </Stage>
  );
}
