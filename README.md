# Restaurant Manager

A comprehensive app designed to streamline restaurant operations, enhance
customer experience, and optimize table management.

## Features

- **Table Management**:
  - Allow customers to check table availability and occupy a table digitally.
  - Assign waiters to tables for seamless service.
- **Online Menu**:
  - Provide a digital menu accessible via QR code or in-app.
  - Enable customers to place orders directly from their devices.
- **Order Management**:
  - Track and manage orders efficiently, from preparation to delivery.
  - Notify waitstaff when an order is ready.
- **(Possible upcoming feature)Customer Messaging**:
  - Allow customers to communicate with their assigned waiter in real-time.
  - Improve service speed and satisfaction.
- **Billing & Payments**:
  - Generate digital bills and provide multiple payment options.
  - Allow split payments for group dining.

## What's new: app revamp

- **Brand-new design**: the whole client UI was rebuilt on a shared design
  system (`Resturant/components/ds`): cards, chips, badges, buttons, steppers,
  empty states, the Plus Jakarta Sans font, Ionicons, haptic feedback and press
  animations.
- **Appetizing colors**: warm tomato-orange and amber colors, tuned for both
  light and dark mode, with gradient art for tables and banners.
- **Every screen redesigned**: login, signup, home, profile, menu, customer
  needs, the staff terminal, owner dashboard and management screens, the waiter
  dashboard, and the order and needs views.
- **Food pictures**: meals get pictures automatically from a free food picture
  API (TheMealDB / TheCocktailDB), served through the C# server; owners can
  pick a picture while adding a meal.
- **Smoother menu and ordering**: category filters, quantity steppers, a live
  order summary and a sticky "Place order" bar.
- **Modern notifications**: themed toast messages on every platform instead of
  Android-only toasts and alerts.
- **More reliable live connection**: SignalR now negotiates and falls back to
  Server-Sent Events or long polling when WebSockets can't connect.
- **Works in the browser**: the server now allows the Expo web app through CORS
  (allowed sites are listed in `Server/appsettings.json`).
- **Waiters can mark needs as served**: added the missing server method behind
  the "Served" button.
- **Latest versions**: Expo SDK 58 and .NET 11.

## Goals

Restaurant Manager aims to enhance the dining experience by making restaurant
operations more efficient and customer-friendly. With features like digital
table occupancy, real-time messaging, and online menu ordering, the app seeks to
modernize restaurant workflows and improve service quality.

---

### Created by

**Julian Totry**
