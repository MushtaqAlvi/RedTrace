# Develop a Chrome Extension — RedTrace: Personal Engineering Companion for Redmine

## 1. Project Overview

Develop a professional, production-ready Chrome and Microsoft Edge browser extension that acts as a personal ticket tracking, technical work logging and delivery management companion for an existing Redmine portal.

My client already uses Redmine as their official ticket management system. I am a standard Redmine user, not an administrator. I have permission to view tickets, add comments, change ticket statuses, assign tickets to other users and return tickets after completing deliveries.

I work as a software engineer. My responsibilities include resolving technical and functional issues across multiple client environments, preparing work lists, making deliveries to clients, resolving rejected deliveries, and handling tickets received from colleagues.

The purpose of this extension is not to replace Redmine but to provide a personal productivity and engineering tracking layer integrated directly into the existing Redmine interface.

## 2. Core Requirements

- No Redmine administrator access should be required.
- No server-side Redmine plugins or modifications should be required.
- Redmine REST API access must not be mandatory.
- Support multiple Redmine instances and configurable portal URLs.
- Automatically identify the currently opened Redmine ticket.
- Maintain personal information separately from the official Redmine ticket data.
- Store personal data locally without requiring an external backend or cloud service.
- Support multiple tickets, environments, savelists, deliveries and historical activities.
- Do not automatically submit comments or modify official ticket properties without explicit user action.
- Allow export of data in excel sheet and JSON file. Also can import vie json file.
- Allow to open a seperate dashboard in seperate TAB with full auditing and reporting of tickets.

## 3. Recommended Technology Stack

Use modern, maintainable and open-source technologies:

- Chrome Extension Manifest V3
- WXT browser extension framework

The extension should work independently without a backend server.

## 4. Redmine Integration

Implement a configurable content script that detects Redmine ticket pages.

Automatically extract available and authorized information from the currently opened ticket this will only required in the case of new ticket creation entry in the tracking extensino, on seperate dashboard show options for detaisl but in in tea bside view dont show all the thigns to save visible user space.

For example
- Ticket ID
- Ticket subject
- Ticket URL
- Project
- Status
- Creation date
- Last updated date


Use DOM-based integration as the primary approach.

Support different Redmine versions, themes and installations hosted under custom URL paths. Use configurable selectors and graceful fallback mechanisms when expected HTML elements are unavailable.

Do not bypass Redmine permissions or attempt to retrieve information that the authenticated user cannot normally access.

## 5. Integrated Ticket Sidebar

When I open a Redmine ticket, automatically display an integrated, collapsible personal tracking sidebar alongside the existing ticket interface.

The sidebar should provide the following tabs:

- Overview
- Personal Notes
- Work Logs
- Environments
- Savelists of delivereis
- Deliveries related to savelist

The sidebar should automatically load existing personal information associated with the current ticket.

Do not require me to manually create a ticket in the extension.

Provide a compact and expandable interface that does not interfere with Redmine's existing functionality.

Support a browser-native side panel and, optionally, an injected sidebar within the Redmine page.

Personal statuses must remain independent of the actual Redmine ticket status.

Suggested personal statuses:

- Not Started
- Under Analysis
- In Development
- Fixed
- Testing
- Waiting for Colleague
- Waiting for Client
- Savelist Pending
- Ready for Delivery
- Delivered
- Rejected
- Ready for Redelivery
- Accepted
- On Hold
- Completed

Allow users to configure additional personal statuses and tags.

Identify tickets using the Redmine instance and ticket ID together to prevent conflicts between different client portals.

## 7. Personal Notes Management

Implement a dedicated personal notebook for every ticket.

Features should include:

- Multiple notes per ticket
- Automatic saving
- Rich text or Markdown support
- Note creation and modification timestamps
- Searchable notes
- Pinned notes
- Note categories
- Code snippets
- Technical observations
- Root cause analysis
- Troubleshooting instructions
- Copy-to-clipboard functionality

These notes must be stored in the extension's local database.

They must never be automatically published to Redmine, including through Redmine's built-in Private Notes feature.

Clearly distinguish between locally stored personal notes and official Redmine comments.

## 8. Environment Management

Create an environment management module to maintain multiple project environments.

Environment information may include:

- Environment name
- Server reference
- Personal remarks

Example environments:

- DEV (.31)
- TEST (.32)
- UAT (.69)
- Development (.8)
- Pre-production

Allow users to define their own environments rather than hardcoding these examples.

A single ticket can be worked on across multiple environments.

Maintain a historical record of what changes were performed, when they were performed and on which environment.

Do not store server passwords or banking credentials.

## 9. Technical Work Logs

Allow me to record multiple technical activities against each ticket.

Each work log should contain:

- Ticket reference
- Activity date and time
- Environment
- Activity type
- Description of the work
- Technical changes
- Root cause
- Solution
- Related savelist
- Time spent
- Outcome
- Pending actions
- Personal remarks

Supported activity types should include:

- Ticket Received
- Analysis Performed
- Issue Investigated
- Development Started
- Code Modified
- Configuration Modified
- Issue Fixed
- Testing Performed
- Savelist Created
- Savelist Updated
- Savelist Transferred
- Delivery Prepared
- Ticket Delivered
- Delivery Rejected
- Correction Performed
- Ticket Reassigned
- Colleague Handover
- Follow-up
- Personal Note Added

Provide a quick activity logging form that can be accessed directly from the ticket sidebar.

The logging process should be fast and require minimal manual input.

Automatically populate the current ticket ID, date and time.

## 10. Saved List Management

Implement a saved-list management module for Redmine project and delivery workflows.

A ticket may have multiple savelists, and each savelist may have multiple revisions.

Store:

- Savelist name
- Associated ticket
- Source environment
- Target environment, if applicable
- Created by
- Creation date
- Revision number
- Modification date
- Related application names
- Related record IDs
- Savelist contents
- Delivery readiness
- Dependencies
- Technical remarks

Allow users to paste or import savelist contents manually.

Provide functionality to:

- Create savelists
- Update savelists
- Create new revisions
- Compare revisions
- Identify added records
- Identify removed records
- Identify modified content where available
- Detect duplicate records across tickets
- Search for project applications and record IDs
- Copy savelist names and contents
- Associate multiple savelists with a delivery

Never overwrite historical savelist revisions when preparing new deliveries.

A previously delivered savelist revision must remain available for historical reference.

## 11. Delivery Management

A single ticket can have multiple delivery attempts.

Create a dedicated delivery management module rather than storing only the latest delivery information against a ticket.

Each delivery should include:

- Delivery ID
- Ticket ID


Maintain all delivery attempts independently.

A new delivery must not overwrite or remove earlier delivery records.

## 12. Rejection Management

When a delivered ticket is rejected by the client, allow me to record:

- Related delivery attempt
- Rejection date
- Rejection reason
- Client feedback
- Missing configurations
- Required corrections
- Responsible developer
- Target environment
- Corrective actions
- Updated savelist revision
- Subsequent redelivery reference

Link rejection records to the exact rejected delivery.

Display the entire sequence of deliveries, rejections, corrections and redeliveries in the ticket timeline.


## 15. Redmine Comment Generator

Implement a customizable comment template engine.

Allow users to generate professional Redmine delivery comments using existing personal ticket information.

Support template variables such as:

- Ticket ID
- Ticket subject
- Environment
- Savelist
- Savelist revision
- Delivery date
- Delivery attempt
- Technical remarks
- Correction summary
- Validation instructions

Provide separate templates for:

- Initial delivery
- Redelivery
- Configuration correction
- Technical correction
- Delivery on behalf of a colleague
- Request for clarification
- Request for validation
- Testing results

Allow users to preview and edit generated comments.

Provide buttons to:

- Copy comment
- Insert comment into the existing Redmine notes field
- Save as draft
- Save as personal delivery remark

Inserting a comment must not automatically submit the Redmine form.

Do not automatically change the assignee, status, priority, criticality or Private Notes checkbox.

Only mark a delivery as officially submitted after successful submission is confirmed or the user manually confirms it.

Prevent duplicate delivery records when capturing the same official journal entry.

## 17. Full Personal Dashboard

Develop a complete dashboard accessible from the browser extension toolbar.

The dashboard should include the following modules:

- Overview
- All Tickets
- My Work Logs
- Environment Management
- Savelist Repository
- Delivery Management
- Weekly Delivery Planner
- Rejected Tickets
- Colleague Handovers
- Personal Notes
- Knowledge Base
- Calendar
- Reports and Analytics
- Settings
- Backup and Restore

Dashboard statistics should include:

- Total tracked tickets
- Tickets fixed today
- Tickets fixed this week
- Tickets fixed this month
- Tickets ready for delivery
- Tickets delivered this week
- Rejected deliveries
- Tickets awaiting validation
- Pending colleague handovers
- Tickets by environment
- Tickets by project module
- Tickets by project
- Average delivery attempts
- Personal contribution distribution

Use professional charts, cards, tables and activity feeds.

All dashboard statistics must be calculated from actual stored data rather than hardcoded values.


Do not include sensitive information by default.

## 21. Database Architecture

Design a normalized and scalable local IndexedDB database.

Suggested entities:

- RedmineInstances
- Clients
- Projects
- Tickets
- TicketMetadataSnapshots
- Environments
- PersonalNotes
- WorkLogs
- Savelists
- SavelistRevisions
- SavelistObjects
- DeliveryBatches
- Deliveries
- DeliveryItems
- DeliveryFeedback
- Rejections
- Handovers
- Colleagues
- CommentTemplates
- Tags
- TicketTags
- Attachments
- ActivityLogs
- KnowledgeArticles
- Reminders
- UserSettings

Implement appropriate primary keys, foreign-key references, indexes, validation and transactional operations at the application level.

Support one-to-many and many-to-many relationships.

Implement database versioning and migration support using Dexie.js.

Preserve historical records and prevent accidental data loss.

## 22. UI/UX Requirements

Design a professional enterprise-grade interface suitable for software engineers, banking consultants and technical support professionals.

The design should resemble modern productivity applications such as Linear, Notion and GitHub Projects while complementing Redmine.

Requirements:

- Clean and modern interface
- Responsive layouts
- Light and dark modes
- Collapsible navigation
- Professional data tables
- Kanban views
- Calendar views
- Activity timelines
- Global search
- Keyboard shortcuts
- Quick action menus
- Status indicators
- Advanced filters
- Sortable columns
- Pagination
- Toast notifications
- Confirmation dialogs
- Empty states
- Error states
- Loading indicators
- Accessible controls
- Consistent typography and spacing

Avoid excessive gradients, oversized components, unnecessary animations and decorative elements.

Prioritize speed, usability and information density.

## 23. Security and Privacy

The extension will be used in a banking-related enterprise environment.

Security and privacy are mandatory.

- Store data locally by default.
- Do not transmit ticket information to external services.
- Do not implement external telemetry or analytics.
- Do not collect Redmine passwords, session cookies or authentication credentials.
- Restrict browser permissions to configured Redmine domains.
- Request optional host permissions instead of unrestricted access to all websites.
- Respect existing Redmine authorization rules.
- Never bypass access controls.
- Sanitize user-generated HTML and imported content.
- Prevent cross-site scripting vulnerabilities.
- Validate all messages exchanged between extension components.
- Separate personal data from official Redmine data.
- Prevent accidental submission of personal notes.
- Minimize the amount of client information stored locally.
- Provide configurable data retention.
- Provide complete data deletion functionality.
- Support password-encrypted backup exports using established cryptographic standards.
- Do not store customer banking records, production secrets or confidential credentials.

Document the security limitations of browser-local storage.

Usage must be subject to the organization's security and data handling policies.

## 24. Backup and Restore

Implement reliable backup and recovery functionality.

Features should include:

- Complete database export
- Selective ticket export
- JSON backup
- Password-encrypted backup
- Import and restore
- Backup format versioning
- Data validation before restoration
- Duplicate detection
- Merge or replace options
- Restore preview
- Backup reminders

Ensure the user can migrate personal tracking information between approved browser profiles or computers.

## 25. Testing Requirements

Implement comprehensive testing for:

- Redmine ticket detection
- DOM extraction
- Different Redmine themes and URL structures
- Multiple Redmine instances
- Local database operations
- Database migrations
- Personal note persistence
- Savelist revisions
- Multiple delivery attempts
- Rejection and redelivery workflows
- Comment generation
- Safe comment insertion
- Confirmed submission detection
- Duplicate prevention
- Backup and restore
- Data import and export
- Browser permissions
- Security validations

Provide mock Redmine HTML pages and realistic synthetic ticket data for development and testing.

Do not require access to a real client Redmine portal during development.

## 26. Development Phases

### Phase 1 — Core Extension

- Project setup
- Manifest V3 configuration
- Redmine instance configuration
- Automatic ticket detection
- Integrated sidebar
- IndexedDB database
- Personal notes
- Personal ticket statuses
- Environment management
- Basic dashboard

### Phase 2 — Technical Tracking

- Work logs
- Savelist management
- Savelist revision history
- Activity timeline
- Colleague handovers
- Global search


### Phase 4 — Advanced Productivity

- Redmine issue list enhancements
- Kanban views
- Calendar views
- Reminders
- Knowledge base
- Reports and analytics
- Excel export

## 27. Expected Deliverables

Deliver a complete, functional project containing:

- Full extension source code
- Production-ready project structure
- Manifest configuration
- Database schema
- Database migrations
- Reusable UI components
- Redmine integration layer
- Complete dashboard
- Ticket sidebar
- Working business logic
- Automated tests
- Mock Redmine pages
- Synthetic demonstration data
- README.md
- Architecture documentation
- Database relationship documentation
- Security documentation
- Installation instructions
- Development instructions
- Production build instructions
- Packaged browser extension

Do not stop after providing recommendations, architectural diagrams or a development plan.

Actually create the source code, implement the functionality, install required dependencies, execute tests, resolve build errors and produce a working browser extension.

Do not create placeholder buttons, non-functional interfaces, fake integrations or hardcoded dashboard statistics.

Use open-source dependencies with compatible licenses.

When real Redmine behavior cannot be verified, use documented behavior, mock HTML fixtures and clearly identify the integration points requiring validation against the actual portal.

Make reasonable technical decisions independently and document important assumptions.

The final product should be maintainable, modular, extensible, secure and ready for installation as an unpacked extension through Chrome or Edge developer mode.
