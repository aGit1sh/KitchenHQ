# KitchenHQ
## An all-in-one kitchen stock organizer, grocery-list builder, and time saver

This software allows you to effortlessly and comprehensively keep track of all the food in the house. It keeps track of all the essential information for each item, including location, quantity, units, expiration date, category, and low threshold. This allows users to get all the information they need about an item without much effort. A main screen shows all the locations, as this is the broadest category to organize items by. Clicking on each location displays all items stored in that location. This allows users to easily find items so long as they know which location they might be stored in. All locations and items are completely customizable, and users can add as many as they want. This customizability allows this software to adapt to all users’ setups in their homes. The grocery list is the most useful part of this website. It displays a check-box style list of all items with alerts, and lets users click off each box. Users can also expand the list to show all items. Users can change item quantities directly from the list, removing the need to find and update the item in the main inventory grid. More features, like a search bar, a notification dropdown, and more, enhance the experience, giving users all the features they would need in a food organization software like this. 

What promted this software are a set of problems almost all of us have experienced:
Picture making a complicated and delicious recipe and seeing an ingredient you remember having, but don't know where it is. You spend 5 minutes foraging through your pantry for it but to no avail. You search closet after closet and still cannot find it. Minutes of your precious time wasted in the search and you end up continuing wihout it; the next day as you look for something in a closet you see the ingreient sittign right in front of your nose. 
Or how about another scenario:
After carefully constructing a grocery list over the week, you make the long trip out to get grociers, all to come back and realize you fogot something important like milk or bread. Its the worst!
This food planner effortlessly lets you keep track of your stock so that you KNOW when you need something and have it all in a nice display when it comes time to get groceries. 
This software is aimed at anyone who buys and keeps their own food. 

## User Stories 

### Story 1: Cost estimate
#### Statement: 

> As a grocery shopper on a budget, I want cost estimate for groceries, so that I know roughly how much I am paying for groceries this week.

#### Success Criteria:

* Given the cost of all items that are low in stock/expired, then I can see how much all of them would cost
* Given an item's price is not initialized, then the item is assumed to cost $0
* Given an item is not low in stock/expired, then it's price is not included in the grocery cost estimate
    * I can see the cost of the item in the display using quantity*price

#### Error Criteria: at least one Given/When/Then criterion for an error outcome.

* Given an item's price is inputted as negative, then an error is reported

### Story 2: Search function
#### Statement: 

> As someone who keeps track of food, I want a search function so that I can find where an item is and how much I have of it easily when making food. I should be able to seach for items by name or category. 

#### Success Criteria: 

* Given I search for an item, then a list of all items that contain the string of entered digits consecutively in their names or categories is included. 
    * I.e. The string the user enters must appear intact at some point in the name/category of an item for it to be included. It all the characters are present but are our of order, then the item is not included
* Given two items have the same name or category, then they are both included in the list returned

#### Error Criteria: 

* Given no item names or categories match the sequence of letters I type in exactly, then an error is returned specifying that there are no matches

### Story 3: Order items by interaction frequency
#### Statement: 

> As a grocery shopper, I want a way to view items ordered by interaction frequency, so that it more naturally follows a sequence of foods I buy the most appear at the top. It just helps with organization and useability. 

#### Success Criteria: Given/When/Then criteria for the story working as intended. Each is a specific, checkable condition: Given states the preconditions and Then the postconditions.

* Given a user interaction with an item, then the item's interactions property is incremented
    * Interactions are whenever a user clicks and that has to do with the item. This could be things like changing its quantity, editing it, checking it off the grocery list, etc. 

#### Error Criteria: at least one Given/When/Then criterion for an error outcome.

* Given the interactions are set to be a negative number, then an error will be reported

### Story 4: Update items from grocery list
#### Statement: 

> As an efficient shopper, I want to update item quantities directly from the grocery list, so that I don't have to navigate to the main inventory grid to make quick updates while shopping.

#### Success Criteria: 

* Given an item is displayed on the grocery list, then an inline quantity input/stepper control is available directly next to the item name
* Given I increment or decrement the quantity directly on the grocery list, then the main inventory database updates the item's stored quantity immediately in real time
* Given an item's quantity is updated via the grocery list to exceed its low threshold, then the item automatically unchecks or removes itself from the active grocery list alerts
* Given I check off an item's checkbox on the grocery list, then its status is marked as purchased without requiring page navigation

#### Error Criteria: at least one Given/When/Then criterion for an error outcome.

* Given a user inputs a non-numeric character or a negative number into the inline quantity editor, then an error is reported and the item's previous quantity is restored


### Story 5: Saving items/locations/inventory
#### Statement: 

> I want my grocery data to survive a refresh, because uploading all this data takes a long time. 

#### Success Criteria: 

* Even if the server is refreshed, the entire inventory survives and can be displayed yet again as normal.
* When an object is initialized, data is saved and each modification to data resaves it

#### Error Criteria: 

* Invalid objects (ones that break the invariants) are not saved

### Story 6: Corrupted storage files do not affect the program
#### Statement: 

> I want any stored data of my inventory to be loaded when the software restarts, and any corrupted files should not be loaded to protect privacy. 

#### Success Criteria: 

* When a program restarts, any persisted data is extracted and the user's data can be restored

#### Error Criteria:

* Given a missing save file, then a fresh inventory will be created
* Given a corrupted save file/one that breaks inventory/item/location, all broken parts will be deleted, but normal/functioning parts will be saved

### Story 7: Viewing the inventory
#### Statement: 

> As I am a stickler for organization and presentation, the inventory should be displayed in many formats. The homescreen should be a grid of all the location widgets, and clicking on any of the locations should display the items in it. There should also be a button to see the entire inventory. 

#### Success Criteria: 

* A grid of location widgets is displayed in the home screen
* Clicking on any location widget displays a grid of all item widgets for that location
* There is a button to see the grid of all items 

#### Error Criteria:

* Items that are not in the location are not displayed
* If an item's location is changed, this change is immediately reflected and the item is removed from the current location list that is being viewed (it it's in it)

### Story 8: Change items quantities from grocery list
#### Statement: 

> For navigational ease, I want widgets of items to be simple and modern: there should be + and - buttons to quickly change quantity, and quantity, category, and name should be displayed. A small edit symbol can be clicked to easily edit/see all fields. Same for location, but only the temperatureZone and name will be displayed on a location widget. 

#### Success Criteria: 

* An item widget shows its name, quantity, and category
* Item widgets have + and - buttons to increment/decrement quantity
* Item widgets have a edit (pencil) symbol to see/change all fields except interactions and id
* Location widgets show their name, and temperature zone
* Location widgets have an edit (pencil) symbol to see/change all fields except interactions and id

#### Error Criteria:

* Invalid inputs into the edit boxes for either item or location widgets are not accepted
* Users cannot decrement quantity to below 0


## Final Design

### Locations
A grid showing all locations. 
* Each location card shows its name, temperature zone, number of items, and an edit button
* There is also a button to add a location

#### Code:
* DashboardForms manages the edit/add location forms that pop up. 
* editors.ts also manages editing locations and the forms. 
* DashboardDeletions manages deleting a location, and any error messages. 
* Dashboard class manages all actions and and events, communicating between the html and api.ts
* Inventory.ts manages the rendering of location cards. 
* Layout.ts manages the main page layout (navbar, body, etc.)
* notice.ts (class PageNotice) manages alerts on the website. 


### Items
A grid of all items in the inventory. 
* Has buttons to add an item at the top. Clicking on it opens a form showing all the editable fields of an item
* A search field allows users to search for the item by name or category. 
* A sort field lets users sort how items appear. 
* Each item gets a card with +/- buttons, an edit button, and their name, location, total price, quantity (with units), and kind. 

#### Code:
* DashboardForms manages the edit/add item forms that pop up. 
* editors.ts also manages editing items and the forms. 
* DashboardDeletions manages deleting a item, and any error messages. 
* Dashboard class manages all actions and and events, communicating between the html and api.ts
* Inventory.ts manages the rendering of item cards with renderItemCard()
* Layout.ts manages the main page layout (navbar, body, etc.)
* notice.ts (class PageNotice) manages alerts on the website. 

### Grocery List
A grid of all items that are either low in stock or are expired. 
* Shows a grid just like in the inventory, except that items also have a "purchased" checkbox that can be clicked to mark the items as purchased
* Shows the total cost estimate of the grocery list at the top


#### Code:
* All the item card code is same as for the items inventory display. 
* Dashboard 
* Inventory.ts manages the rendering of item cards. The purchased box is also managed here with a boolean parameter. 
* Layout.ts manages the main page layout (navbar, body, etc.)
* notice.ts (class PageNotice) manages alerts on the website.


### Strengths
* The frontend separates rendering, interaction state, and HTTP communication: view modules generate the page markup, Dashboard delegates DOM events and coordinates updates, and ApiClient manages endpoint calls and validates successful response shapes. This keeps changes to page presentation from being mixed into request handling.
* The backend separates URL routing from endpoint behavior and model state. The route table maps methods and paths to handlers; handlers validate request data and call `Inventory` operations; the model constructors and operations enforce domain invariants. This lets REST behavior be tested through `dispatch` without starting an HTTP listener.
* Persistence loading reconstructs items and locations through their parsers and model constructors rather than assigning saved JSON directly into model fields. This re-applies the same invariants when data is restored after a restart.

### Weaknesses
* The Item constructor takes many parameters. Several adjacent arguments have the same primitive type, so a call site can accidentally swap values without a type error; the long calls are also harder to scan. A named options object or factory would make construction clearer, while still applying defaults and validating invariants centrally.
* Each state-changing handler mutates the in-memory Inventory and then rewrites the complete JSON file. If the write fails, the handler returns an error but does reverse the already-applied in-memory change; the current process can therefore show a change that was not persisted. Fixing this could involve writing the JSON to a different file, transferring existing JSON over, then moving the new files content to inventory.json and deleting the temporary file. 

## Demo Video
[Video file](/resources/Project%20Demo.mov) This might be slightly over the time limit, because I was't able to crop the end. The google vid should be just under, as required. 

[Google Vid](https://docs.google.com/videos/d/1EtcfC4JzzkyjUOaAckwszm0emFu1bc8X3fmsSlfQkzQ/play?usp=sharing) in case the file doesn't work