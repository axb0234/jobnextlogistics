# JobNext Logistics

A comprehensive mobile warehouse and logistics management application built with Apache Cordova/Monaca. This application enables warehouse staff to manage material receipts, material issues, stock returns, lot tracking, and inventory operations through a mobile-first interface.

## 📱 Overview

**JobNext Logistics** is a cross-platform mobile application designed for warehouse operations management. It provides real-time inventory tracking, material issue management, stock return processing, and comprehensive reporting capabilities. The application supports barcode/QR code scanning, offline capabilities, and integrates with a backend API for data synchronization.

### Key Features

- **Material Receipt Management (MRN)**: Track and manage incoming materials with lot tracking
- **Material Issue Management**: Handle various types of material issues:
  - Issue to Project
  - Issue from Sales Order
  - Stock Transfer between locations
  - Return to Vendor
  - Issue to Subcontractor/Machine/Customer/Waste/Bar Bending
- **Stock Return Management**: Create and manage issue return notes for approved material issues
- **Lot Management**: Track materials by lot codes with expiry dates and locations
- **Location Query**: Search and query stock by warehouse locations
- **Stock Reports**: Generate and view inventory reports
- **QR/Barcode Scanning**: Scan lot codes, material codes, and issue codes for quick data entry
- **Approval Workflows**: Request and manage approvals for material issues and returns
- **Warehouse Map**: Visual representation of warehouse layout and stock locations

## 🏗️ Architecture

### Technology Stack

- **Framework**: Apache Cordova 12.0.0 / Monaca
- **UI Framework**: jQuery Mobile 1.4.5, Bootstrap 5
- **JavaScript Libraries**: jQuery 1.12.4, jQuery UI
- **Icons**: Font Awesome
- **Build Tool**: Monaca CLI
- **Development Server**: Browser-sync

### Platform Support

- Android (API Level 35)
- iOS
- Progressive Web App (PWA) capable

### Core Plugins

- `@monaca/monaca-plugin-barcode-scanner` - QR/Barcode scanning
- `cordova-plugin-camera` - Camera access for scanning
- `cordova-plugin-inappbrowser` - In-app browser for PDF viewing
- `cordova-plugin-file-opener2` - File opening capabilities
- `monaca-plugin-monaca-core` - Monaca core utilities

## 📁 Project Structure

```
JobNext Logistics/
├── www/                          # Web application source
│   ├── index.html               # Login page
│   ├── landing.html             # Main menu/dashboard
│   ├── scripts/                 # JavaScript modules
│   │   ├── index.js             # Authentication & login
│   │   ├── landing.js           # Navigation & menu handlers
│   │   ├── issuelist.js         # Material issue list management
│   │   ├── mrnlist.js           # Material receipt list
│   │   ├── stockreturn.js       # Stock return list
│   │   ├── editissuereturn.js   # Edit issue return functionality
│   │   ├── custom.js            # Form validation & UI helpers
│   │   ├── utils.js             # Utility functions
│   │   ├── qr.js                # QR code scanning utilities
│   │   └── ...                  # Other feature modules
│   ├── styles/                  # CSS stylesheets
│   ├── images/                  # Image assets
│   ├── fonts/                   # Font files
│   └── components/              # Reusable components
├── config.xml                   # Cordova configuration
├── package.json                 # NPM dependencies
└── README.md                    # This file
```

## 🚀 Getting Started

### Prerequisites

- Node.js (v14 or higher)
- NPM or Yarn
- Monaca CLI (for building mobile apps)
- Android Studio / Xcode (for native builds)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd "JobNext Logistics"
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Run development server**
   ```bash
   npm run dev
   ```
   This starts a local development server at `http://localhost:8080`

### Building for Mobile

1. **Install Monaca CLI** (if not already installed)
   ```bash
   npm install -g monaca-cli
   ```

2. **Login to Monaca**
   ```bash
   monaca login
   ```

3. **Build for Android/iOS**
   ```bash
   monaca remote build android
   monaca remote build ios
   ```

## 🔑 Authentication

The application uses token-based authentication:

1. User enters credentials on `index.html`
2. Credentials are validated against the backend API
3. Authentication token and user info are stored in `sessionStorage`
4. Token is included in all subsequent API requests

### Session Storage Keys

- `auth`: User authentication data (UserID, Token, DisplayName)
- `license`: Server configuration (serverroot URL)
- `editIssueReturnId`: Temporary storage for issue return ID navigation

## 📡 API Integration

The application communicates with a RESTful API backend. All API endpoints follow the pattern:

```
https://{serverroot}/api/{EndpointName}
```

### Key API Endpoints

#### Material Issue Management
- `MobileProjectsGetMaterialIssueList` - Get list of material issues
- `MobileProjectsGetIssueDetails` - Get details of a specific issue
- `MobileProjectsCreateMaterialIssueApprovalRequest` - Request approval for issue
- `MobileProjectsDeleteIssue` - Delete an issue
- `MobileProjectsAddStockIssueToReturn` - Create stock return from issue

#### Material Receipt (MRN)
- `MobileProjectsGetMRNList` - Get list of material receipt notes
- `MobileProjectsGetMRNDetails` - Get MRN details

#### Stock Return
- `MobileProjectsGetIssueReturnList` - Get list of issue return notes
- `MobileProjectsGetIssueReturnHeader` - Get return note header
- `MobileProjectsGetIssueReturnDetails` - Get return note items
- `MobileProjectsAddItemToIssueReturn` - Add item to return note
- `MobileProjectsDeleteItemFromIssueReturn` - Remove item from return
- `MobileProjectsCreateIssueReturnApprovalRequest` - Request approval
- `MobileProjectsDeleteIssueReturn` - Delete return note

### API Request Format

All API requests include:
- `UserID`: Authenticated user ID
- `Token`: Authentication token

Example:
```javascript
$.ajax({
    type: "GET",
    url: "https://" + license.serverroot + "/api/EndpointName",
    data: {
        "UserID": auth.UserID,
        "Token": auth.Token,
        // ... other parameters
    }
})
```

## 🎯 Key Features Explained

### 1. Material Issue Management

**Location**: `issuelist.html` / `scripts/issuelist.js`

- View list of material issues with pagination
- Filter by status (Created, Approved)
- Search by issue code, job, material, etc.
- Create new issues (redirects to appropriate screen based on issue type)
- Edit issues (only for "Created" status)
- Request approval for issues
- Delete issues (only for "Created" status)
- Download PDF of issue notes
- **Return Button**: For approved issues, create a stock return note

### 2. Stock Return Management

**Location**: `stockreturn.html` / `scripts/stockreturn.js`

- View list of issue return notes
- Filter by status (Created, Approved)
- Search by return code, job, issue code
- Edit return notes (only for "Created" status)
- Request approval
- Delete return notes
- Download PDF of return notes
- QR code scanning for quick search

**Edit Return Note**: `editissuereturn.html` / `scripts/editissuereturn.js`

- View return note header and items
- Add items from original issue note
- Remove items from return
- Request approval
- Items show balance available to return
- Prevents adding items already fully returned

### 3. Material Receipt (MRN)

**Location**: `mrnlist.html` / `scripts/mrnlist.js`

- View list of material receipt notes
- Search and filter functionality
- View MRN details
- Download PDF documents

### 4. QR/Barcode Scanning

**Location**: `scripts/qr.js`

The application supports QR code scanning for:
- Lot codes
- Material codes
- Issue codes
- Return codes

QR codes can be in format:
- Raw codes: `MRN/00000000123`
- Formatted codes: `STKRET:RET/IN/C55/PR/268/75`

The scanner automatically parses formatted codes and extracts the entity code.

### 5. Approval Workflows

Material issues and returns require approval:
- Status: "Created" → Can be edited/deleted
- Status: "Approved" → Cannot be modified, can create returns

Approval requests are sent via API and status is updated in real-time.

## 🎨 UI/UX Features

- **Responsive Design**: Mobile-first approach with Bootstrap
- **Card-based Layout**: Material cards with expandable details
- **Status Badges**: Visual indicators for Created/Approved status
- **Toast Notifications**: Success/error messages
- **Loading Indicators**: Busy states during API calls
- **Pagination**: Efficient data loading with page-based navigation
- **Search & Filter**: Real-time search across multiple fields

## 🔒 Security

- Token-based authentication
- Session storage for sensitive data (not localStorage)
- HTTPS API communication
- Input validation on forms
- XSS protection through proper escaping

## 📝 Code Conventions

### JavaScript

- Uses jQuery for DOM manipulation
- ES5-compatible (no ES6+ features for broader compatibility)
- Function-based organization (not class-based)
- Global functions for page-specific logic
- Session storage for state management

### Naming Conventions

- HTML files: `camelCase.html` (e.g., `issuelist.html`)
- JavaScript files: `camelCase.js` (e.g., `issuelist.js`)
- Functions: `camelCase` (e.g., `loadData()`, `convertIssueToList()`)
- Variables: `camelCase` (e.g., `currentData`, `issueReturnId`)

### File Organization

- One HTML file per screen
- One JavaScript file per screen (same name as HTML)
- Shared utilities in `utils.js`, `custom.js`
- API client patterns in individual modules

## 🧪 Testing

### Development Testing

1. Use browser developer tools for debugging
2. Test on mobile devices via Monaca preview
3. Test QR scanning on physical devices
4. Verify API responses in Network tab

### Browser Compatibility

- Chrome/Edge (latest)
- Safari (iOS)
- Chrome (Android)
- Cordova WebView

## 🐛 Known Issues & Limitations

- URL rewriting on server may strip query parameters (workaround: use sessionStorage)
- Optional chaining (`?.`) not supported (use traditional null checks)
- Some older browsers may not support ES2020 features

## 📚 Additional Resources

### Documentation

- [Cordova Documentation](https://cordova.apache.org/docs/en/latest/)
- [Monaca Documentation](https://docs.monaca.io/)
- [jQuery Mobile Documentation](https://api.jquerymobile.com/)
- [Bootstrap Documentation](https://getbootstrap.com/docs/5.0/)

### Key Dependencies

- jQuery 1.12.4
- jQuery Mobile 1.4.5
- Bootstrap 5
- Font Awesome
- Monaca Core Plugin

## 🤝 Contributing

When contributing to this project:

1. Follow existing code style and conventions
2. Test on both Android and iOS if possible
3. Ensure backward compatibility with older browsers
4. Update this README if adding new features
5. Use descriptive commit messages

## 📄 License

See LICENSE file for details.

## 👥 Support

For issues, questions, or contributions, please contact the development team or create an issue in the repository.

---

**Version**: 1.1.5  
**Last Updated**: January 2026
