# DIGIVIK_WorkFlow — Working Local V10

## Windows quick start

1. Extract the ZIP using **Extract All**.
2. Open `DIGIVIK_WorkFlow_WORKING_V10` folder.
3. Double-click `START_DIGIVIK_WINDOWS.bat`.
4. Open http://localhost:5175 if Chrome did not open automatically. Keep the black command window open.

**Alternative:** Double-click `index.html`. This runs without Node.js, Python, or the internet.

## VS Code / npm

This version INCLUDES `package.json`, so `npm run dev` or `npm start` works without installation. `npm install` is optional and has no third-party dependencies. Requires Node.js 18+ for npm server mode.

## Demo credentials

- Admin: `admin@digivik.local` / `admin123`
- POC: `poc@digivik.local` / `poc123`
- Ads: `ads@digivik.local` / `ads123`

## Manager and CEO access

Social Media Manager accounts open the **Manager Dashboard**. A manager sees workflow, calendars, tasks and notifications for clients assigned to that manager, including the assigned POC, content writer, graphic designer and video editor. Work owned by another manager is excluded from those team views.

CEO Manager accounts retain company-wide workflow access and can open **Employees** to review every employee's role and Active/Disabled status. Employee access is read-only for the CEO; only Admin can create accounts, change roles, reset passwords or disable logins.

Saving a new task/calendar item or changing its workflow status creates an in-app **Workflow started** or **Workflow update** notice. The assigned manager and production team receive the notice, while CEO Manager, Admin Manager and Admin can see all workflow notices. These notices are stored in this browser and are not email, mobile push or background notifications.

## Add several employee accounts

Sign in as Admin, open **Employees**, then choose **+ Add multiple employees**. Enter each employee's full name, unique login email, dashboard role, password and Active/Disabled access. Use **+ Add another employee** or **Remove employee** to adjust the rows. Generate a password per row, or use **Generate empty passwords** to fill blank password fields while keeping passwords you already entered.

Choose **Save changes** to create the accounts together. Completely blank rows are ignored. Missing details, invalid roles, short passwords and duplicate emails block the whole batch until corrected; entered details stay available for editing. New accounts appear in Employees and remain saved after a refresh. Only Active accounts can sign in. Existing accounts can still be managed with **Edit / Reset password**.

## Sales lead board and employee logins

The **Sales Manager Dashboard** and **Leads** page use a client card board with **Cold**, **Warm**, **Hot** and **Converted** columns. Use **+ Add client lead** to enter the company, contact, sales employee and stage. Phone, email, follow-up date, deal value in INR and notes are optional. Edit details from a card, drag it to another stage, or use its **Move to** dropdown on a phone or keyboard. Counts show the filtered leads, Hot leads, follow-ups due and conversions.

Admin can create accounts through **Employees** with the **Sales Manager** or **Sales Executive** role. Both roles open the sales board after login. Sales Managers can view the team's leads, filter by employee and assign or reassign cards. Sales Executives can create leads for themselves and view/update only their assigned cards, including through the Leads page. Admin, Admin Manager and CEO Manager can also manage the team pipeline through their permitted sales pages. Search finds clients, contacts, phone numbers, emails, owners and notes. Login changes clear the previous user's search, employee filter and notices.

Moving or saving a lead as **Converted** creates a client and keeps its sales owner/contact details, or links an existing client with the same company name. Repeated conversion, including after reopening a lead in another stage, reuses that client. Client team assignments remain available in **Clients**. Converted leads retain their sales history; they cannot be deleted from the lead editor. Existing leads and login accounts remain saved after refreshing.

Employee logins and updates share the existing local browser storage. Separate devices or browsers do not synchronize; shared staff access across devices requires a backend.

## Ads Manager calendar and running campaigns

The **Ads Manager Dashboard** and **Ads Calendar** show Ads Calendar campaigns by date. The Ads dashboard replaces the general task queue, overdue production tasks and tracking-sheet button. Ads Manager logins do not have a Tasks navigation item. Admin and other production users retain their common task sheet and saved work.

Choose a month, client and date, then use **+ Add ad on this date**. Set the posting date as the ad start date, an optional end date, the Ads Manager and the run status: **Scheduled**, **Running**, **Paused** or **Completed**. A blank end date creates a single-day campaign. A campaign appears on every date in its range, including when the range crosses into another month. Each campaign card offers **Edit campaign** and a **Run status** selector. Video/Reel campaigns retain a separate video editor alongside the Ads Manager.

**Ads running today** lists campaigns saved as Running whose date range includes today. A future start appears Scheduled; an elapsed range appears Completed. Paused and Completed statuses are retained until changed. This is the saved campaign schedule/status in this local app, rather than a connection to an external ad platform. Ads Manager employees see and update their own assigned campaigns; Admin can filter across Ads Managers. Viewing a calendar does not add its full plan to the task sheet. Saving or editing an ad updates its same linked production record.

## Feature test

1. Sign in with Admin credentials.
2. Confirm imported plans are visible in Calendar and are absent from Tasks until saved. Open Calendar → select date → Add entry → Save.
3. Open Tasks → see linked entry. Edit its deadline and verify the corresponding calendar item is updated.
4. Open Tasks → `+ Add task / calendar item`. Choose Manual / pending task, Feed, Story or Ads; use a date group's Add button for work on a specific day.
5. Visit Employees and Dashboard pages, test roles and filters.

**Caution:** This is a local single-browser demo. Passwords, roles and tasks are stored in localStorage, so not secure or synced between devices. Don't use actual client data or real employee passwords. Browser data is tied to the origin, so `file://` and `localhost` keep separate storage. The V10 ZIP is a standalone package based on V9 and does not modify your old V4 files.


## Targeted V10 update — Employee dropdowns + Elix’r December 2026
Original V10 interface and scripts retained. Role-specific assignment dropdowns: POC Vidhi/Trisha/Vidhesh; Graphic Designer Suraj/Rushikesh/Sakib; Content Writer Kumkum/Vidhesh/Trisha/Vidhi/Shifa; Manager Maurice/Aniket/Pratiksha; Ads Manager Tohit/Mource; Video Editor Omkar/Kartik.

Elix’r calendar: 26 items verified against the [linked calendar tab](https://docs.google.com/document/d/1UdRsNLGoB_R1UGPn0gsFZluqIlAP9ooWz5Y8L67JVR8/edit?tab=t.qpikm1kka7m6). The requested target is December 2026. The source still contains August/September dates, so day numbers are retained and weekdays are recalculated for December. There are 24 dated calendar plans, plus two undated pending tasks. Importing or opening the calendar does not add its plans to the task sheet. Saving an added or edited calendar entry creates or updates only its linked task. Original `31sep` is flagged for review and mapped to December 31. Production deadlines were not supplied: dated items provisionally use their posting date as the deadline. Copy, references, KPA, objective and data are retained. `ELIX_DATE_REVIEW.csv` lists all 26 mappings and original table rows; rebuild it with `node scripts/build-elix-review.cjs`.

The source is imported once per revision (`elixDecemberV10Revision`). Browsers that imported the previous version update the same Elix source records without creating duplicates. The refresh sets Vidhi as POC, Kumkum for content and Suraj for design, and updates source content and December dates. Workflow status, priority and unrelated work remain intact; overwritten source fields are kept in each record's `previousCalendarImport` backup. Subsequent reloads preserve edits until the source revision changes. Staff assignment records need login credentials configured by Admin before they can sign in. Manual task creation continues via Tasks → + Add task / calendar item → Manual / pending task. Undated pending tasks can be edited without assigning dates.

## Employee calendars and separate staff dropdowns

Calendar, Story Calendar, Ads Calendar and Tasks offer client, employee role and employee filters. Choose a role, then an employee to see that person's work. Manager filters show work for their assigned clients. Calendar cards show the designer/owner; date details also show POC, writer and manager. Choosing Elix’r in a calendar's client dropdown opens December 2026 automatically. Previous/Next still navigate freely; an empty month offers a link to the month containing the client's matching plan. In Clients, Elix’r → Open calendar also opens December. Source calendar links are available on the client row.

Each assignment dropdown uses its own list, in the order above. Vidhi, Trisha and Vidhesh share one employee record across POC and writing. Maurice and Mource remain separate names as supplied. Design and Reel/video editing have separate assignment fields, so Suraj can design a Reel while Omkar or Kartik edits it. Elix source items do not receive an editor unless one was already assigned. For graphics, the owner follows the selected designer; Reel/Video offers Omkar/Kartik, and ads offers Tohit/Mource. Changing roles clears an incompatible owner; Reel to Video retains the editor. Older saved assignments remain a hidden current value until reassigned. Selecting a client fills its default POC, writer, designer and appropriate owner.

Staff setup has its own one-time migration, so it works even when the calendar was imported earlier. Existing account credentials and disabled status are preserved.

## BIM Mantra December 2026 calendars

The three supplied BIM Mantra workbooks are included as a revisioned December 2026 import: 23 production items, 31 daily stories and 10 ad campaigns. Production and story rows retain editing/posting dates, owners, copy, references, data links, asset links and notes. Ad rows also retain approval dates, campaign ranges, platform, audience/budget and run details. Selecting BIM Mantra in Feed, Story or Ads Calendar opens December 2026 automatically.

## Filled dummy client calendars — December 2026

The supplied `DIGIVIK_December_2026_Filled_Dummy_Calendars.zip` is included as a revisioned import for four clients: 2KB, 7A, Chimbori and Firefly. It adds 108 dated calendar entries (48 Feed, 40 Story and 20 Ads) with the supplied edit deadlines, posting dates, POC, writer, designer/video editor/ad owner, production status, captions, creative briefs and reference placeholders. Each client is added to Clients with its supplied team and opens directly in December 2026.

These source rows remain calendar plans until a user edits or activates one, so merely loading or browsing a calendar does not create duplicate task-sheet work. Reloading is idempotent, and an already-linked task is refreshed in place when the source revision changes. The sample content and reference IDs are placeholders and must be reviewed before publishing. Rebuild the browser data asset from extracted CSV files with `node scripts/build-dummy-december-calendars.cjs <directory>`.

All 64 BIM Mantra plans are linked into the Tracking Sheet by their editing/deadline date. Reloading does not duplicate tasks or overwrite user edits while the source revision is unchanged. Rebuild `bimmantra_december_2026.js` from the three workbooks with `python -X utf8 scripts/inspect-calendar-xlsx.py --build bimmantra_december_2026.js <production.xlsx> <story.xlsx> <ads.xlsx>`.

The 15-day feed coverage alert is client-wise. A client with exactly 14 of the next 15 days covered receives a one-day-short warning; larger gaps show the covered-day count and first missing dates. Each notice is visible to that client's assigned manager, POC and content writer, plus Admin, Admin Manager and CEO Manager accounts. Content Writer accounts now have access to Alerts.

## Common date-wise Tracking Sheet

Tasks combines date-matched Feed, Story and Ads calendar entries with saved and manual/pending tasks. Calendar entries appear in the sheet without creating duplicate task records; editing an entry links or updates its task. Opening the app, browsing dates or opening a date's task sheet does not change saved work. It opens on the present date in Asia/Kolkata, with today's work first and earlier incomplete or undated tasks underneath. Carry-forward does not change dates or duplicate entries. Approved, Published, Done and Completed work is excluded from earlier incomplete tasks. Marking an earlier task complete removes it from the carry-forward view while keeping the sheet on today. Client, employee, calendar and status filters remain independent of calendar browsing. Show all work displays every date, including future and completed work.

Work is grouped by day. Track by production/due date (posting date is the fallback when no deadline is set) or by posting date, then choose a month or exact date. Previous day, Next day and a manually selected date show that exact date; the checkbox can also include older incomplete and undated tasks. Today + incomplete restores today's production work and carry-forward. Month and All dates show their full date range. Undated work stays in an Unscheduled / Pending group. Add incomplete task starts a manual task with To Do status on the selected date and displays it with pending work after saving.

Edit either date directly in a task row; a linked calendar entry updates immediately. Edit opens assignments, status, copy and remarks. Each date group has Add on this date, and the selected date has its own Add button. New items can be manual tasks or Feed, Story or Ads entries; calendar items create one linked task automatically. Calendar posting dates are required, while manual work may remain undated. New tasks use the selected date, or the first day of a selected month.

Feed and Story calendars have a Common Tracking Sheet button that opens today plus incomplete work. A selected Feed/Story calendar day has Task sheet for this date, which opens that exact posting date and client across all calendar types. Ads Calendar uses its campaign/date view and run status controls. Designer and editor assignments keep their separate dropdowns.

Run `npm test` (or `npm.cmd test` in Windows PowerShell) for staff migration, assignment menus, owner changes, employee calendars, common-sheet filters and linked task checks. No dependencies need installing.

Existing browser data is migrated once: unchanged linked tasks still marked Planned, with no recorded creation/edit, are kept in `calendarPlannedTasks` outside the active task sheet. Calendar entries remain available. Manual tasks, work with progress, recorded edits and uncertain records stay active. Saving a parked calendar entry restores its original task ID. No archived task data is discarded.


## V11 Client Calendar & Designer Workspace add-on
- Admin, POC and Content Writer keep V10 calendars and Tracking Sheet. A calendar save creates or updates one linked Tracking Sheet task by entry ID.
- New Designer Workspace: single-column assigned tasks; status updates (Not Received, Pending, In Progress, Changes Required, Done), client filter, text search, brief/caption and reference links, and local creative upload.
- Uploaded reference images and completed creatives are stored in browser IndexedDB (up to 15 MB each), not the ZIP. Files remain on the current browser/device, and cannot be accessed from other computers. Do not use the demo for confidential assets.
- New Performance page with date/month counts. Feed and Story calendars now offer Month / Week / Day views.
- The original V10 UI and other dashboards are retained. Older status labels stay intact for existing records; the five production statuses are available going forward.
- Demo logins are stored in localStorage, and are NOT secure authentication. Cross-device synchronization and server uploads require a backend.
- Before first launch, back up your previous browser data; do not clear your localStorage. Use the same localhost origin if you need previous saved records.


## V11.1: BIM Mantra and all clients — editable date-wise calendar

In **Calendar** or **Story Calendar**, choose **BIM Mantra** (or any other client) in the Client filter. The selected client shows a **Date-wise calendar filling** table below the existing month grid. Select an empty day to **Add on this date**, or choose **+ Add content** in the new table. Each existing entry offers **Edit details** and editable **Post date** and **Production deadline** fields. Changes update the *same* linked task by its calendar entry ID; a new task is not created when rescheduling. The **Task Sheet** link opens the selected date/client. Existing BIM Mantra imported December work and other clients remain intact. The date-wise editor also works for Story Calendar. The Ads Calendar retains its existing campaign controls.
