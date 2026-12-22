# PlayCount 🎮 

![Downloads](https://rapid-dawn-2246.slick0.workers.dev/downloads)
![Updates](https://rapid-dawn-2246.slick0.workers.dev/updates)

<img src="/assets/playcount-logo.png" alt="PlayCount Banner" width="500"/>

**PlayCount** is a powerful plugin for the Steam Deck that displays real-time player counts for your Steam games. Stay informed about the active player base of any game in your library or while exploring the Steam Store. Enhance your gaming decisions with data at your fingertips! 👥

---

## ✨ Features

### Display Features
- **Real-Time Data**: View live player counts for your Steam Library games
- **Steam Store Integration**: Displays live player counts directly on Steam Store pages
- **User-Friendly Interface**: Clean, minimal, and non-intrusive design
- **Animated Counter**: Smooth number transitions when player counts update
- **Custom Icons**: Choose from multiple icon styles (dot, signal, wifi, globe, users, gamepad, power)
- **Position Options**: Place the badge in different locations (top-right, top-left)
- **Color-Coded Status**: Different colors based on player count ranges (platinum, gold, silver, bronze)

### Advanced Statistics
- **Detailed Analysis**: View comprehensive player statistics including:
  - Current player count
  - 24-hour peak
  - 7-day and 30-day averages
  - Historical trends
  - All-time peak with date
- **Trend Analysis**: Advanced metrics including:
  - Volatility scoring
  - Stability analysis
  - Growth predictions
  - Hourly trends
  - Weekend vs. weekday patterns

### Customization Options
- **Badge Customization**:
  - Five styles: Classic, Native, Skyline, Outline and Minimal
  - Color themes, or custom colors for badge, text and icon
  - Adjustable size
  - Rounded or sharp corners
  - Show/hide "Online" text
  - Multiple icon options
- **Store Display Settings**:
  - Adjustable text size
  - Customizable position
  - Vertical alignment options
  - Show/hide "Online" text
  - Icon selection

### Interactive Features
- **Click Actions**: 
  - Quick access to detailed stats modal
  - Three popup styles to choose from: Native (default), Skyline and Classic
  - Direct link to SteamCharts (Ctrl+Click)
  - Interactive charts and graphs
- **Cached Data**: Efficient data storage to reduce API calls

---

## 🎥 Video Demo

[![Watch the video](https://img.youtube.com/vi/-kPegdF-kqY/hqdefault.jpg)](https://www.youtube.com/watch?v=-kPegdF-kqY)

## 📸 Screenshots  

### Game Library View

| | |
|:---:|:---:|
| <img src="/assets/PlayCount2.jpg" alt="Game Library View" width="400"/> | <img src="/assets/PlayCount1.jpg" alt="Game Library View" width="400"/> |

### Store Page Integration

| | |
|:---:|:---:|
| <img src="/assets/PlayCount.jpg" alt="Store Page Integration" width="400"/> | 

### Advanced PlayCount Stats

| | |
|:---:|:---:|
| <img src="/assets/PlayCountStats1.jpg" alt="PlayCountStats 1" width="400"/> | <img src="/assets/PlayCountStats2.jpg" alt="PlayCountStats 2" width="400"/> |
| <img src="/assets/PlayCountStats3.jpg" alt="PlayCountStats 3" width="400"/> | <img src="/assets/PlayCountStats4.jpg" alt="PlayCountStats 4" width="400"/> | 

### Settings

| | |
|:---:|:---:|
| <img src="/assets/settings1.png" alt="Settings 1" width="400"/> | <img src="/assets/settings2.png" alt="Settings 2" width="400"/> |
| <img src="/assets/settings3.png" alt="Settings 3" width="400"/> | <img src="/assets/settings4.png" alt="Settings 4" width="400"/> |

---

## 🚀 Installation  

### Method 1: Decky Store (Recommended)  

1. Install [Decky Loader](https://github.com/SteamDeckHomebrew/decky-loader).  
2. Open the Decky Store (🛒) from the Quick Access Menu on your Steam Deck.  
3. Search for "PlayCount."  
4. Click **Install** and restart Decky Loader.  

### Method 2: Manual Installation  

1. Install [Decky Loader](https://github.com/SteamDeckHomebrew/decky-loader).  
2. Download `PlayCount.zip` from the [latest GitHub release](https://github.com/itsOwen/playcount-decky/releases/latest) under **Assets**.
3. Open Decky Loader's settings and enable **Developer Mode**.
4. Navigate to **Developer → Install Plugin from ZIP File**.
5. Select the downloaded `PlayCount.zip` and confirm installation.

---

## 🛠️ Development  

### Prerequisites  

- Node.js 16 or higher  
- pnpm (a fast, disk space-efficient package manager)  
- Steam Deck or Desktop environment with Decky Loader installed  

### Building from Source  

1. Clone the repository:  
   ```bash
   git clone https://github.com/itsOwen/playcount-decky.git
   cd playcount-decky
   ```  
2. Install dependencies:  
   ```bash
   pnpm install
   ```  
3. Build the plugin:  
   ```bash
   pnpm run build
   ```  

To run the tests (needs Node.js 22.18 or higher):
```bash
pnpm test
```

#### Packaging and Testing

After building, run these commands from the project root to package the compiled plugin and its metadata into a zip file:

```bash
mkdir -p PlayCount
cp -r dist package.json plugin.json LICENSE README.md PlayCount/
zip -r PlayCount.zip PlayCount/
```

Transfer `PlayCount.zip` to your Steam Deck and follow steps 3–5 of [Manual Installation](#method-2-manual-installation).

---

## 🤝 Contributing  

We welcome contributions from the community!  

### How to Contribute  

1. **Fork** the repository.  
2. Create a new feature branch:  
   ```bash
   git checkout -b feature/YourFeature
   ```  
3. Commit your changes:  
   ```bash
   git commit -m "Add YourFeature"
   ```  
4. Push your branch:  
   ```bash
   git push origin feature/YourFeature
   ```  
5. Open a Pull Request on GitHub.  

For major changes, please open an issue to discuss your ideas first.  

---

## 🐛 Known Issues  

- **No current issues reported.**  
- If you encounter any bugs, please [open an issue](https://github.com/itsOwen/playcount-decky/issues).  

---

## 📝 License  

This project is licensed under the **BSD-3-Clause License**. See the [LICENSE](LICENSE) file for more details.  

---

## 🌟 Credits  

Special thanks to the following contributors and resources:  

- [OMGDuke](https://github.com/OMGDuke)  
- [JtdeGraaf](https://github.com/JtdeGraaf)  
- [eXhumer](https://github.com/eXhumer)  
- [FrogTheFrog](https://github.com/FrogTheFrog)
- [TrainDoctor](https://github.com/TrainDoctor)
- [Decky Loader](https://github.com/SteamDeckHomebrew/decky-loader)

---

## 📱 Connect with Me  

[![GitHub](https://img.shields.io/badge/GitHub-100000?style=for-the-badge&logo=github&logoColor=white)](https://github.com/itsOwen)  

---

## 💖 Support the Project  

If you find PlayCount helpful, consider supporting the project:  

- ⭐ Star the repository  
- 🐛 Report bugs  
- 💡 Suggest new features  
- 🤝 Contribute to the code  

Let's build something awesome together!
