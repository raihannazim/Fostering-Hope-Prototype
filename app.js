"use strict";

/* Stores the base URL for the application API. */
let endpoint = "https://xomqeh1u2g.execute-api.us-east-1.amazonaws.com/default/Project04Ch";
let inventory = [];
let cart = [];
let orders = [];
let users = [];
let isOrderSubmissionInProgress = false;
let currentPageName = "";
let editingInventoryItemId = "";
let inventoryLoaded = false;
let inventoryLoading = false;
let inventoryRequestNumber = 0;
let isInventoryWriteInProgress = false;

/* Displays a Bootstrap alert message in the requested message element. */
function setMessageController(messageId, message, alertClass) {
    let messageElement = $("#" + messageId);
    messageElement.html(message);
    messageElement.removeClass();
    if (alertClass != "") {
        messageElement.addClass("alert " + alertClass);
    }
}

/* Returns the URL fragment used for a page in the browser's history. */
function getPageHistoryHashController(pageName) {
    let pageId = "div-welcome";
    if (pageName == "public") {
        pageId = "div-catalog";
    } else if (pageName == "contact") {
        pageId = "div-contact";
    } else if (pageName == "login") {
        pageId = "div-login";
    } else if (pageName == "signup") {
        pageId = "div-signup";
    } else if (pageName == "cart") {
        pageId = "div-cart";
    } else if (pageName == "admin-inventory") {
        pageId = "div-admin-inventory";
    } else if (pageName == "admin-users") {
        pageId = "div-admin-users";
    } else if (pageName == "admin-orders") {
        pageId = "div-admin-orders";
    }
    return "#" + pageId;
}

/* Updates navigation visibility for the current page and entry session. */
function updatePublicNavigationController(pageName) {
    let role = localStorage.getItem("role");
    if (pageName == "public" || pageName == "welcome" || pageName == "login" || pageName == "signup" || pageName == "") {
        $("#btn-go-back").hide();
    } else {
        $("#btn-go-back").show();
    }

    if (pageName == "welcome" || !hasEntrySessionController()) {
        $(".chapter-nav").hide();
        $("#btn-show-cart").hide();
        $("#btn-logout").hide();
        $("#btn-guest-login").hide();
        $("#btn-guest-signup").hide();
        $("#div-admin-navigation").hide();
    } else if (role == "admin") {
        $(".chapter-nav").hide();
        $("#btn-show-cart").hide();
        $("#btn-logout").show();
        $("#btn-guest-login").hide();
        $("#btn-guest-signup").hide();
        $("#div-admin-navigation").show();
    } else if (role == "guest") {
        $(".chapter-nav").show();
        $("#btn-show-cart").show();
        $("#btn-logout").hide();
        $("#btn-guest-login").show();
        $("#btn-guest-signup").show();
        $("#div-admin-navigation").hide();
    } else {
        $(".chapter-nav").show();
        $("#btn-show-cart").show();
        $("#btn-logout").show();
        $("#btn-guest-login").hide();
        $("#btn-guest-signup").hide();
        $("#div-admin-navigation").hide();
    }
}

/* Stores app page changes so the global Back button uses website history. */
function updatePageHistoryController(pageName, historyAction) {
    if (historyAction == "none") {
        currentPageName = pageName;
        updatePublicNavigationController(pageName);
        return;
    }

    if (historyAction == "replace" || currentPageName == "") {
        window.history.replaceState({"page": pageName}, "", getPageHistoryHashController(pageName));
    } else if (currentPageName != pageName) {
        window.history.pushState({"page": pageName}, "", getPageHistoryHashController(pageName));
    }

    currentPageName = pageName;
    updatePublicNavigationController(pageName);
}

/* Restores a page when browser Back or Forward changes the history entry. */
function handleBrowserHistoryController(historyState) {
    if (historyState && historyState["page"]) {
        showContentController(historyState["page"], "none");
    }
}

/* Returns to the previous page in this website's browser history. */
function goBackController() {
    window.history.back();
}

/* Escapes text before inserting stored inventory and order data into HTML. */
function escapeHtml(value) {
    let safeValue = String(value);
    safeValue = safeValue.replace(/&/g, "&amp;");
    safeValue = safeValue.replace(/</g, "&lt;");
    safeValue = safeValue.replace(/>/g, "&gt;");
    safeValue = safeValue.replace(/"/g, "&quot;");
    safeValue = safeValue.replace(/'/g, "&#39;");
    return safeValue;
}

/* Reads an array from localStorage and reports invalid saved data. */
function readStoredArrayController(storageKey, messageId) {
    let storedText = localStorage.getItem(storageKey);
    if (!storedText) {
        return [];
    }

    let storedArray = [];
    try {
        storedArray = JSON.parse(storedText);
    } catch (error) {
        console.log(error);
        setMessageController(messageId, "Saved " + storageKey + " data could not be read. Starting with an empty list.", "alert-danger");
        return [];
    }

    if (!Array.isArray(storedArray)) {
        setMessageController(messageId, "Saved " + storageKey + " data is not in the expected format. Starting with an empty list.", "alert-danger");
        return [];
    }
    return storedArray;
}

/* Loads the shared inventory from the database for every app view. */
function loadInventoryController(successCallback, errorCallback) {
    inventoryRequestNumber = inventoryRequestNumber + 1;
    let requestNumber = inventoryRequestNumber;
    inventoryLoading = true;
    inventoryLoaded = false;
    setMessageController("msg-catalog", "Loading wishlist inventory...", "alert-info");
    setMessageController("msg-inventory", "Loading inventory...", "alert-info");
    renderCatalog();
    renderAdminInventoryController();
    renderCart();

    $.ajax({
        "url": endpoint + "/inventory",
        "method": "GET",
        "success": function(results) {
            console.log(results);
            if (requestNumber != inventoryRequestNumber) {
                if (typeof errorCallback == "function") {
                    errorCallback();
                }
                return;
            }
            if (!Array.isArray(results)) {
                inventory = [];
                inventoryLoaded = false;
                inventoryLoading = false;
                setMessageController("msg-catalog", "The inventory service returned an unexpected response.", "alert-danger");
                setMessageController("msg-inventory", "The inventory service returned an unexpected response.", "alert-danger");
                renderCatalog();
                renderAdminInventoryController();
                renderCart();
                if (typeof errorCallback == "function") {
                    errorCallback();
                }
                return;
            }

            inventory = results;
            inventoryLoaded = true;
            inventoryLoading = false;
            setMessageController("msg-catalog", "", "");
            setMessageController("msg-inventory", "", "");
            renderCatalog();
            renderAdminInventoryController();
            renderCart();
            if (typeof successCallback == "function") {
                successCallback();
            }
        },
        "error": function(data) {
            console.log(data.responseText);
            if (requestNumber != inventoryRequestNumber) {
                if (typeof errorCallback == "function") {
                    errorCallback();
                }
                return;
            }
            inventory = [];
            inventoryLoaded = false;
            inventoryLoading = false;
            let errorMessage = getApiErrorMessageController(data, "Could not load wishlist inventory. Please try again.");
            setMessageController("msg-catalog", errorMessage, "alert-danger");
            setMessageController("msg-inventory", errorMessage, "alert-danger");
            renderCatalog();
            renderAdminInventoryController();
            renderCart();
            if (typeof errorCallback == "function") {
                errorCallback();
            }
        }
    });
}

/* Returns an item's need level based on its stock compared with its target. */
function getPriority(item) {
    let stock = Number(item["quantityInStock"]);
    let target = Number(item["targetQuantity"]);
    if (target <= 0 || stock >= target) {
        return "Fully stocked";
    }

    let percentage = stock / target * 100;
    if (percentage < 25) {
        return "High need";
    }
    if (percentage <= 75) {
        return "Medium need";
    }
    return "Low need";
}

/* Returns the Bootstrap badge class for an inventory priority. */
function getPriorityClass(priority) {
    if (priority == "High need") {
        return "text-bg-danger";
    }
    if (priority == "Medium need") {
        return "text-bg-warning";
    }
    if (priority == "Low need") {
        return "text-bg-success";
    }
    return "text-bg-secondary";
}

/* Returns a numeric rank for sorting items by need. */
function getPriorityRank(item) {
    let priority = getPriority(item);
    if (priority == "High need") {
        return 1;
    }
    if (priority == "Medium need") {
        return 2;
    }
    if (priority == "Low need") {
        return 3;
    }
    return 4;
}

/* Returns the number of items still needed to meet the target. */
function getRemainingNeed(item) {
    let remaining = Number(item["targetQuantity"]) - Number(item["quantityInStock"]);
    if (remaining < 0) {
        remaining = 0;
    }
    return remaining;
}

/* Calculates the progress bar percentage without going above the target. */
function getProgressPercent(item) {
    let target = Number(item["targetQuantity"]);
    if (target <= 0) {
        return 100;
    }
    let percentage = Number(item["quantityInStock"]) / target * 100;
    if (percentage < 0) {
        percentage = 0;
    }
    if (percentage > 100) {
        percentage = 100;
    }
    return percentage;
}

/* Finds an inventory record by item ID. */
function findInventoryItemController(itemId) {
    for (let i = 0; i < inventory.length; i++) {
        if (String(inventory[i]["itemId"]) == String(itemId)) {
            return inventory[i];
        }
    }
    return null;
}

/* Counts how many units of an item are currently in the cart. */
function getCartQuantity(itemId) {
    let quantity = 0;
    for (let i = 0; i < cart.length; i++) {
        if (String(cart[i]["itemId"]) == String(itemId)) {
            quantity = quantity + Number(cart[i]["quantity"]);
        }
    }
    return quantity;
}

/* Formats a price for display. */
function formatPrice(price) {
    let numberPrice = parseFloat(price);
    if (isNaN(numberPrice)) {
        numberPrice = 0;
    }
    return "$" + numberPrice.toFixed(2);
}

/* Renders the filtered and sorted donation catalog. */
function renderCatalog() {
    if (!inventoryLoaded) {
        if (inventoryLoading) {
            $("#div-catalog-items").html("<div class=\"col-12\"><p class=\"alert alert-info\">Loading wishlist inventory...</p></div>");
        } else {
            $("#div-catalog-items").html("");
        }
        return;
    }

    let selectedCategory = $("#select-category").val();
    let selectedSort = $("#select-sort").val();
    let catalogItems = [];

    for (let i = 0; i < inventory.length; i++) {
        if (selectedCategory == "all" || selectedCategory == inventory[i]["category"]) {
            catalogItems.push(inventory[i]);
        }
    }

    for (let i = 0; i < catalogItems.length; i++) {
        for (let j = 0; j < catalogItems.length - i - 1; j++) {
            let shouldSwap = false;
            if (selectedSort == "name") {
                if (String(catalogItems[j]["itemName"]).toLowerCase() > String(catalogItems[j + 1]["itemName"]).toLowerCase()) {
                    shouldSwap = true;
                }
            } else if (selectedSort == "price") {
                if (Number(catalogItems[j]["price"]) > Number(catalogItems[j + 1]["price"])) {
                    shouldSwap = true;
                }
            } else {
                let firstRank = getPriorityRank(catalogItems[j]);
                let secondRank = getPriorityRank(catalogItems[j + 1]);
                if (firstRank > secondRank) {
                    shouldSwap = true;
                } else if (firstRank == secondRank && String(catalogItems[j]["itemName"]).toLowerCase() > String(catalogItems[j + 1]["itemName"]).toLowerCase()) {
                    shouldSwap = true;
                }
            }

            if (shouldSwap) {
                let savedItem = catalogItems[j];
                catalogItems[j] = catalogItems[j + 1];
                catalogItems[j + 1] = savedItem;
            }
        }
    }

    let catalogHtml = "";
    if (catalogItems.length == 0) {
        let emptyMessage = "No items match this category.";
        if (inventory.length == 0 && selectedCategory == "all") {
            emptyMessage = "No inventory items are currently available.";
        }
        catalogHtml = "<div class=\"col-12\"><p class=\"alert alert-info\">" + emptyMessage + "</p></div>";
    }

    for (let i = 0; i < catalogItems.length; i++) {
        let item = catalogItems[i];
        let itemId = escapeHtml(item["itemId"]);
        let itemName = escapeHtml(item["itemName"]);
        let category = escapeHtml(item["category"]);
        let sizeAge = escapeHtml(item["sizeAge"]);
        let description = escapeHtml(item["description"]);
        let priority = getPriority(item);
        let priorityClass = getPriorityClass(priority);
        let stock = Number(item["quantityInStock"]);
        let target = Number(item["targetQuantity"]);
        let remainingNeed = getRemainingNeed(item);
        let cartQuantity = getCartQuantity(item["itemId"]);
        let addLimit = remainingNeed - cartQuantity;
        if (addLimit < 0) {
            addLimit = 0;
        }
        let progress = getProgressPercent(item);
        let progressLabel = stock + " of " + target + " needed";
        if (priority == "Fully stocked") {
            progressLabel = stock + " of " + target + " stocked";
        }

        let buttonMarkup = "<button class=\"btn btn-hope btn-add-to-cart\" data-itemid=\"" + itemId + "\" type=\"button\">Add to Cart</button>";
        let inputDisabled = "";
        if (priority == "Fully stocked") {
            buttonMarkup = "<button class=\"btn btn-outline-hope\" type=\"button\" disabled>Fully stocked, thank you!</button>";
            inputDisabled = " disabled";
        } else if (addLimit == 0) {
            buttonMarkup = "<button class=\"btn btn-outline-hope\" type=\"button\" disabled>All remaining need is in your cart</button>";
            inputDisabled = " disabled";
        }

        let progressColor = "secondary";
        let progressTextClass = "";
        if (priority == "High need") {
            progressColor = "danger";
        } else if (priority == "Medium need") {
            progressColor = "warning";
            progressTextClass = " text-dark";
        } else if (priority == "Low need") {
            progressColor = "success";
        }
        let progressBar = "<div class=\"progress\" role=\"progressbar\" aria-label=\"Stock level for " + itemName + "\" aria-valuenow=\"" + progress + "\" aria-valuemin=\"0\" aria-valuemax=\"100\"><div class=\"progress-bar bg-" + progressColor + progressTextClass + "\" style=\"width: " + progress + "%\">" + escapeHtml(progressLabel) + "</div></div>";
        let card = "<div class=\"col-12 col-md-6 col-xl-4\"><article class=\"card donation-card h-100\"><div class=\"card-body\"><div class=\"catalog-card-heading\"><h3 class=\"card-title\">" + itemName + "</h3><span class=\"badge " + priorityClass + "\">" + priority + "</span></div><p class=\"catalog-category\">" + category + " &middot; " + sizeAge + "</p><p class=\"card-text\">" + description + "</p><p class=\"catalog-price\">Estimated price: " + formatPrice(item["price"]) + "</p>" + progressBar + "<div class=\"catalog-add-row\"><label class=\"form-label\" for=\"input-catalog-quantity-" + itemId + "\">Quantity</label><input class=\"form-control catalog-quantity\" id=\"input-catalog-quantity-" + itemId + "\" type=\"number\" min=\"1\" max=\"" + addLimit + "\" value=\"1\"" + inputDisabled + ">" + buttonMarkup + "</div></div></article></div>";
        catalogHtml = catalogHtml + card;
    }

    $("#div-catalog-items").html(catalogHtml);
    $(".btn-add-to-cart").off("click");
    /* Adds the selected catalog quantity to the cart. */
    $(".btn-add-to-cart").on("click", function() {
        addToCartController($(this).attr("data-itemid"));
    });
}

/* Saves the current cart in localStorage. */
function saveCartController() {
    localStorage.setItem("cart", JSON.stringify(cart));
}

/* Updates the navbar badge with the number of donated units in the cart. */
function updateCartCountController() {
    let count = 0;
    for (let i = 0; i < cart.length; i++) {
        count = count + Number(cart[i]["quantity"]);
    }
    $("#cart-count").html(count);
    $("#btn-show-cart").attr("aria-label", "Donation cart, " + count + " items");
}

/* Adds an item to the cart without exceeding the remaining target quantity. */
function addToCartController(itemId) {
    if (!inventoryLoaded) {
        setMessageController("msg-catalog", "Wishlist inventory is unavailable. Try again after it loads.", "alert-danger");
        return;
    }

    let item = findInventoryItemController(itemId);
    if (!item) {
        setMessageController("msg-catalog", "That catalog item could not be found.", "alert-danger");
        return;
    }

    let inputId = "#input-catalog-quantity-" + itemId;
    let requestedQuantity = Number($(inputId).val());
    let availableQuantity = getRemainingNeed(item) - getCartQuantity(itemId);
    if (isNaN(requestedQuantity) || Math.floor(requestedQuantity) != requestedQuantity || requestedQuantity < 1 || requestedQuantity > availableQuantity) {
        setMessageController("msg-catalog", "Choose a quantity between 1 and the number still needed.", "alert-danger");
        return;
    }

    let foundCartItem = false;
    for (let i = 0; i < cart.length; i++) {
        if (String(cart[i]["itemId"]) == String(itemId)) {
            cart[i]["quantity"] = Number(cart[i]["quantity"]) + requestedQuantity;
            foundCartItem = true;
        }
    }
    if (!foundCartItem) {
        cart.push({"itemId": itemId, "quantity": requestedQuantity});
    }

    saveCartController();
    updateCartCountController();
    renderCatalog();
    setMessageController("msg-catalog", escapeHtml(item["itemName"]) + " added to your donation cart.", "alert-success");
}

/* Removes one item from the cart and saves the updated cart. */
function removeFromCartController(itemId) {
    let updatedCart = [];
    for (let i = 0; i < cart.length; i++) {
        if (String(cart[i]["itemId"]) != String(itemId)) {
            updatedCart.push(cart[i]);
        }
    }
    cart = updatedCart;
    saveCartController();
    updateCartCountController();
    renderCart();
    renderCatalog();
}

/* Updates a cart line while enforcing the remaining inventory need. */
function updateCartController(itemId, requestedValue) {
    let item = findInventoryItemController(itemId);
    let requestedQuantity = Number(requestedValue);
    if (!inventoryLoaded || !item || isNaN(requestedQuantity) || Math.floor(requestedQuantity) != requestedQuantity || requestedQuantity < 1) {
        setMessageController("msg-cart", "Enter a valid whole-number quantity for an available item.", "alert-danger");
        renderCart();
        return;
    }
    if (requestedQuantity > getRemainingNeed(item)) {
        setMessageController("msg-cart", "The cart quantity cannot exceed the number still needed.", "alert-danger");
        renderCart();
        return;
    }

    for (let i = 0; i < cart.length; i++) {
        if (String(cart[i]["itemId"]) == String(itemId)) {
            cart[i]["quantity"] = requestedQuantity;
        }
    }
    saveCartController();
    updateCartCountController();
    renderCart();
    renderCatalog();
}

/* Renders cart rows, totals, quantity controls, and remove buttons. */
function renderCart() {
    let cartHtml = "";
    let grandTotal = 0;
    let hasInvalidItems = false;
    if (cart.length == 0) {
        cartHtml = "<tr><td colspan=\"5\" class=\"text-center\">Your donation cart is empty.</td></tr>";
    }

    for (let i = 0; i < cart.length; i++) {
        let cartItemId = String(cart[i]["itemId"]);
        let safeItemId = escapeHtml(cartItemId);
        let removeButton = "<button class=\"btn btn-outline-hope btn-remove-cart-item\" data-itemid=\"" + safeItemId + "\" type=\"button\">Remove</button>";
        let item = findInventoryItemController(cartItemId);
        if (!inventoryLoaded) {
            let availabilityMessage = "Could not verify item availability.";
            if (inventoryLoading) {
                availabilityMessage = "Checking item availability...";
            }
            cartHtml = cartHtml + "<tr><td>" + availabilityMessage + " (ID: " + safeItemId + ")</td><td>" + escapeHtml(cart[i]["quantity"]) + "</td><td>—</td><td>—</td><td>" + removeButton + "</td></tr>";
            hasInvalidItems = true;
        } else if (!item) {
            cartHtml = cartHtml + "<tr><td><span class=\"text-danger\">Item no longer available</span> (ID: " + safeItemId + ")</td><td>" + escapeHtml(cart[i]["quantity"]) + "</td><td>—</td><td>—</td><td>" + removeButton + "</td></tr>";
            hasInvalidItems = true;
        } else {
            let quantity = Number(cart[i]["quantity"]);
            let price = Number(item["price"]);
            let quantityIsValid = !isNaN(quantity) && Math.floor(quantity) == quantity && quantity >= 1 && quantity <= getRemainingNeed(item);
            let priceIsValid = !isNaN(price) && isFinite(price) && price >= 0;
            let lineTotal = 0;
            let quantityInputClass = "form-control cart-quantity";
            let quantityMessage = "";
            let priceText = "—";
            let lineTotalText = "—";
            if (quantityIsValid && priceIsValid) {
                lineTotal = price * quantity;
                grandTotal = grandTotal + lineTotal;
                priceText = formatPrice(price);
                lineTotalText = formatPrice(lineTotal);
            } else {
                quantityInputClass = "form-control cart-quantity is-invalid";
                quantityMessage = "<small class=\"text-danger\">Review this quantity before submitting.</small>";
                hasInvalidItems = true;
            }

            let itemId = escapeHtml(item["itemId"]);
            let maxQuantity = getRemainingNeed(item);
            let row = "<tr><td>" + escapeHtml(item["itemName"]) + quantityMessage + "</td><td><input class=\"" + quantityInputClass + "\" id=\"input-cart-quantity-" + itemId + "\" data-itemid=\"" + itemId + "\" type=\"number\" min=\"1\" max=\"" + maxQuantity + "\" value=\"" + escapeHtml(cart[i]["quantity"]) + "\"></td><td>" + priceText + "</td><td>" + lineTotalText + "</td><td>" + removeButton + "</td></tr>";
            cartHtml = cartHtml + row;
        }
    }

    $("#table-cart-body").html(cartHtml);
    let totalText = "Grand total: " + formatPrice(grandTotal);
    if (hasInvalidItems) {
        totalText = totalText + " (invalid or unavailable items are excluded)";
    }
    $("#div-cart-total").html(totalText);
    updateCartCountController();
    $(".cart-quantity").off("change");
    /* Saves a changed cart line quantity. */
    $(".cart-quantity").on("change", function() {
        updateCartController($(this).attr("data-itemid"), $(this).val());
    });
    $(".btn-remove-cart-item").off("click");
    /* Removes the selected cart line. */
    $(".btn-remove-cart-item").on("click", function() {
        removeFromCartController($(this).attr("data-itemid"));
    });
}

/* Returns a safe message returned by the API or a local fallback. */
function getApiErrorMessageController(data, fallbackMessage) {
    if (data && typeof data.responseJSON == "string" && data.responseJSON != "") {
        return escapeHtml(data.responseJSON);
    }
    return fallbackMessage;
}

/* Returns true only for a logged-in customer or administrator. */
function isAuthenticatedSessionController() {
    let role = localStorage.getItem("role");
    if (localStorage.getItem("entryMode") == "authenticated" && localStorage.getItem("token") != null && localStorage.getItem("token") != "" && (role == "customer" || role == "admin")) {
        return true;
    }
    return false;
}

/* Prepares the order form or prompts guests to authenticate first. */
function showOrderFormController() {
    if (!isAuthenticatedSessionController()) {
        $("#div-order-form").hide();
        $("#div-order-auth-prompt").show();
        return;
    }
    $("#div-order-auth-prompt").hide();

    if (cart.length == 0) {
        setMessageController("msg-cart", "Add at least one catalog item before placing an order.", "alert-info");
        return;
    }

    $("#div-order-confirmation").hide();
    $("#msg-order-confirmation").html("");
    $("#form-place-order").trigger("reset");
    $("#msg-order").html("");
    $("#msg-order").removeClass();
    $("#msg-cart").html("");
    $("#msg-cart").removeClass();
    $("#input-order-name").val(localStorage.getItem("donorName") || "");
    $("#input-order-email").val(localStorage.getItem("donorEmail") || "");
    $("#select-order-delivery").val("Drop-off");
    $("#div-order-form").show();
}

/* Updates the order submit button while an API request is running. */
function setOrderSubmissionStateController(isSubmitting) {
    isOrderSubmissionInProgress = isSubmitting;
    $("#btn-submit-order").prop("disabled", isSubmitting);
    if (isSubmitting) {
        $("#btn-submit-order").html("Submitting...");
    } else {
        $("#btn-submit-order").html("Submit Donation Order");
    }
}

/* Builds order snapshots from the latest inventory returned by the API. */
function submitDonationOrderController(donorName, donorEmail, deliveryOption) {
    let orderItems = [];
    for (let i = 0; i < cart.length; i++) {
        let item = findInventoryItemController(cart[i]["itemId"]);
        let quantity = Number(cart[i]["quantity"]);
        let price = NaN;
        if (item) {
            price = Number(item["price"]);
        }
        if (!item) {
            setOrderSubmissionStateController(false);
            setMessageController("msg-order", "A cart item is no longer available. Remove it before submitting your order.", "alert-danger");
            renderCart();
            return;
        }
        if (isNaN(quantity) || !isFinite(quantity) || Math.floor(quantity) != quantity || quantity < 1 || quantity > getRemainingNeed(item) || isNaN(price) || !isFinite(price) || price < 0) {
            setOrderSubmissionStateController(false);
            setMessageController("msg-order", "A cart quantity or price is no longer valid. Review your cart before submitting.", "alert-danger");
            renderCart();
            return;
        }
        orderItems.push({
            "itemId": String(item["itemId"]),
            "itemName": item["itemName"],
            "quantity": quantity,
            "price": price
        });
    }

    $("#input-order-token").val(localStorage.getItem("token"));
    $("#input-order-items").val(JSON.stringify(orderItems));
    let the_serialized_data = $("#form-place-order").serialize();
    $("#input-order-token").val("");
    console.log(the_serialized_data.replace(/token=[^&]*/g, "token=[REDACTED]"));
    setOrderSubmissionStateController(true);
    $.ajax({
        "url": endpoint + "/orders",
        "method": "POST",
        "data": the_serialized_data,
        "success": function(results) {
            console.log(results);
            setOrderSubmissionStateController(false);
            if (!results || results.length == 0 || !results[0]["orderNumber"]) {
                setMessageController("msg-order", "The server did not confirm the order. Your cart is unchanged.", "alert-danger");
                return;
            }

            let savedOrder = results[0];
            cart = [];
            saveCartController();
            updateCartCountController();
            renderCart();
            renderCatalog();
            localStorage.setItem("donorName", donorName);
            localStorage.setItem("donorEmail", donorEmail);
            $("#div-order-form").hide();
            setMessageController("msg-order-confirmation", "Thank you for your donation pledge. Your order number is " + escapeHtml(savedOrder["orderNumber"]) + ". Instructions were sent to your email.", "");
            $("#div-order-confirmation").show();
        },
        "error": function(data) {
            console.log(data.responseText);
            setOrderSubmissionStateController(false);
            setMessageController("msg-order", getApiErrorMessageController(data, "Order could not be submitted.") + " Your cart is unchanged.", "alert-danger");
        }
    });
}

/* Rechecks live inventory before submitting a donation pledge. */
function placeOrderController() {
    $("#msg-order").html("");
    $("#msg-order").removeClass();

    if (!isAuthenticatedSessionController()) {
        $("#div-order-form").hide();
        $("#div-order-auth-prompt").show();
        return;
    }
    $("#div-order-auth-prompt").hide();
    if (isOrderSubmissionInProgress) {
        return;
    }

    let donorName = String($("#input-order-name").val()).trim();
    let donorEmail = String($("#input-order-email").val()).trim();
    let deliveryOption = $("#select-order-delivery").val();
    if (donorName == "" || donorEmail == "" || donorEmail.indexOf("@") == -1) {
        setMessageController("msg-order", "Please enter your name and a valid email address.", "alert-danger");
        return;
    }
    if (deliveryOption != "Drop-off" && deliveryOption != "Ship") {
        setMessageController("msg-order", "Choose Drop-off or Ship.", "alert-danger");
        return;
    }
    if (cart.length == 0) {
        setMessageController("msg-order", "Your cart is empty. Add an item before submitting an order.", "alert-danger");
        return;
    }

    setOrderSubmissionStateController(true);
    $("#btn-submit-order").html("Checking inventory...");
    loadInventoryController(function() {
        submitDonationOrderController(donorName, donorEmail, deliveryOption);
    }, function() {
        setOrderSubmissionStateController(false);
        setMessageController("msg-order", "Could not verify current inventory. Your order was not submitted and your cart is unchanged.", "alert-danger");
    });
}

/* Disables inventory controls while an API write and refresh are running. */
function setInventoryWriteStateController(isWriting) {
    isInventoryWriteInProgress = isWriting;
    $("#btn-add-inventory-item").prop("disabled", isWriting);
    $("#btn-save-inventory-item").prop("disabled", isWriting);
    $("#btn-cancel-inventory-item").prop("disabled", isWriting);
    $("#input-inventory-item-name").prop("disabled", isWriting);
    $("#select-inventory-item-category").prop("disabled", isWriting);
    $("#input-inventory-item-size-age").prop("disabled", isWriting);
    $("#input-inventory-item-stock").prop("disabled", isWriting);
    $("#input-inventory-item-target").prop("disabled", isWriting);
    $("#input-inventory-item-price").prop("disabled", isWriting);
    $("#input-inventory-item-description").prop("disabled", isWriting);
    $(".btn-edit-inventory").prop("disabled", isWriting);
    $(".btn-delete-inventory").prop("disabled", isWriting);
    if (isWriting) {
        $("#btn-save-inventory-item").html("Saving...");
    } else if (editingInventoryItemId != "") {
        $("#btn-save-inventory-item").html("Save Changes");
    } else {
        $("#btn-save-inventory-item").html("Save Item");
    }
}

/* Renders database-backed inventory rows for administrators. */
function renderAdminInventoryController() {
    if (!isAuthenticatedSessionController() || localStorage.getItem("role") != "admin") {
        $("#table-inventory-body").html("");
        $("#div-inventory-form").hide();
        return;
    }

    let inventoryHtml = "";
    if (!inventoryLoaded && inventoryLoading) {
        inventoryHtml = "<tr><td colspan=\"9\">Loading inventory...</td></tr>";
    } else if (!inventoryLoaded) {
        inventoryHtml = "<tr><td colspan=\"9\">Inventory could not be loaded.</td></tr>";
    } else if (inventory.length == 0) {
        inventoryHtml = "<tr><td colspan=\"9\">No inventory items have been added.</td></tr>";
    }

    for (let i = 0; inventoryLoaded && i < inventory.length; i++) {
        let item = inventory[i];
        let itemId = escapeHtml(String(item["itemId"]));
        let priority = getPriority(item);
        let row = "<tr><td>" + itemId + "</td><td>" + escapeHtml(item["itemName"]) + "</td><td>" + escapeHtml(item["category"]) + "</td><td>" + escapeHtml(item["sizeAge"]) + "</td><td>" + Number(item["quantityInStock"]) + "</td><td>" + Number(item["targetQuantity"]) + "</td><td><span class=\"badge " + getPriorityClass(priority) + "\">" + priority + "</span></td><td>" + escapeHtml(item["lastUpdated"] || "Not recorded") + "</td><td><div class=\"d-flex flex-wrap gap-2\"><button class=\"btn btn-outline-hope btn-edit-inventory\" data-itemid=\"" + itemId + "\" type=\"button\">Edit</button><button class=\"btn btn-outline-danger btn-delete-inventory\" data-itemid=\"" + itemId + "\" type=\"button\">Delete</button></div></td></tr>";
        inventoryHtml = inventoryHtml + row;
    }
    $("#table-inventory-body").html(inventoryHtml);
    setInventoryWriteStateController(isInventoryWriteInProgress);
}

/* Loads and renders account details from the admin-only API. */
function renderAdminUsersController() {
    if (!isAuthenticatedSessionController() || localStorage.getItem("role") != "admin") {
        $("#table-users-body").html("");
        return;
    }

    let requestToken = localStorage.getItem("token");
    $("#table-users-body").html("<tr><td colspan=\"4\">Loading user accounts...</td></tr>");
    setMessageController("msg-users", "Loading user accounts...", "alert-info");
    $.ajax({
        "url": endpoint + "/users",
        "method": "GET",
        "data": {"token": requestToken},
        "success": function(results) {
            if (!isAuthenticatedSessionController() || localStorage.getItem("role") != "admin" || localStorage.getItem("token") != requestToken) {
                $("#table-users-body").html("");
                return;
            }
            console.log(results);
            if (!Array.isArray(results)) {
                $("#table-users-body").html("<tr><td colspan=\"4\">Account data could not be read.</td></tr>");
                setMessageController("msg-users", "The server returned an unexpected account list.", "alert-danger");
                return;
            }
            users = results;
            if (users.length == 0) {
                $("#table-users-body").html("<tr><td colspan=\"4\">No user accounts found.</td></tr>");
                setMessageController("msg-users", "There are no user accounts to display.", "alert-info");
                return;
            }

            let usersHtml = "";
            for (let i = 0; i < users.length; i++) {
                let fullName = String(users[i]["fname"] || "") + " " + String(users[i]["lname"] || "");
                fullName = fullName.trim();
                let userId = escapeHtml(users[i]["userid"]);
                let row = "<tr><td>" + userId + "</td><td>" + escapeHtml(fullName) + "</td><td>" + escapeHtml(users[i]["username"]) + "</td><td><button class=\"btn btn-outline-danger btn-delete-user\" data-userid=\"" + userId + "\" type=\"button\">Delete</button></td></tr>";
                usersHtml = usersHtml + row;
            }
            $("#table-users-body").html(usersHtml);
            setMessageController("msg-users", "", "");
        },
        "error": function(data) {
            if (!isAuthenticatedSessionController() || localStorage.getItem("role") != "admin" || localStorage.getItem("token") != requestToken) {
                $("#table-users-body").html("");
                return;
            }
            console.log(data.responseText);
            $("#table-users-body").html("<tr><td colspan=\"4\">Could not load user accounts.</td></tr>");
            setMessageController("msg-users", getApiErrorMessageController(data, "Could not load user accounts. Please try again."), "alert-danger");
        }
    });
}

/* Loads and renders database-backed orders for administrators. */
function renderRecentOrdersController() {
    if (!isAuthenticatedSessionController() || localStorage.getItem("role") != "admin") {
        $("#table-orders-body").html("");
        return;
    }

    let requestToken = localStorage.getItem("token");
    $("#table-orders-body").html("<tr><td colspan=\"9\">Loading donation orders...</td></tr>");
    setMessageController("msg-orders", "Loading donation orders...", "alert-info");
    $.ajax({
        "url": endpoint + "/orders",
        "method": "GET",
        "data": {"token": requestToken},
        "success": function(results) {
            if (!isAuthenticatedSessionController() || localStorage.getItem("role") != "admin" || localStorage.getItem("token") != requestToken) {
                $("#table-orders-body").html("");
                return;
            }
            console.log(results);
            if (!Array.isArray(results)) {
                $("#table-orders-body").html("<tr><td colspan=\"9\">Order data could not be read.</td></tr>");
                setMessageController("msg-orders", "The server returned an unexpected order list.", "alert-danger");
                return;
            }
            orders = results;
            if (orders.length == 0) {
                $("#table-orders-body").html("<tr><td colspan=\"9\">No donation orders have been placed.</td></tr>");
                setMessageController("msg-orders", "There are no donation orders to display.", "alert-info");
                return;
            }

            let ordersHtml = "";
            for (let i = 0; i < orders.length; i++) {
                let order = orders[i];
                let accountName = order["accountName"];
                if (accountName == undefined || accountName == null || accountName == "") {
                    accountName = "Guest / Unlinked";
                }
                if (accountName != "Guest / Unlinked" && order["userid"] != undefined && order["userid"] != null) {
                    accountName = accountName + " (ID: " + order["userid"] + ")";
                }

                let orderItemsText = "";
                if (Array.isArray(order["items"])) {
                    for (let j = 0; j < order["items"].length; j++) {
                        if (j > 0) {
                            orderItemsText = orderItemsText + "; ";
                        }
                        orderItemsText = orderItemsText + escapeHtml(order["items"][j]["itemName"]) + " x " + escapeHtml(order["items"][j]["quantity"]);
                    }
                }
                if (orderItemsText == "") {
                    orderItemsText = "No item details";
                }

                let orderId = escapeHtml(order["orderid"]);
                let row = "<tr><td>" + escapeHtml(order["orderNumber"]) + "</td><td>" + escapeHtml(accountName) + "</td><td>" + escapeHtml(order["donorName"]) + "</td><td>" + escapeHtml(order["donorEmail"]) + "</td><td>" + orderItemsText + "</td><td>" + escapeHtml(order["orderDate"]) + "</td><td>" + escapeHtml(order["deliveryOption"]) + "</td><td>" + formatPrice(order["estimatedTotal"]) + "</td><td><button class=\"btn btn-outline-danger btn-delete-order\" data-orderid=\"" + orderId + "\" type=\"button\">Delete</button></td></tr>";
                ordersHtml = ordersHtml + row;
            }
            $("#table-orders-body").html(ordersHtml);
            setMessageController("msg-orders", "", "");
        },
        "error": function(data) {
            if (!isAuthenticatedSessionController() || localStorage.getItem("role") != "admin" || localStorage.getItem("token") != requestToken) {
                $("#table-orders-body").html("");
                return;
            }
            console.log(data.responseText);
            $("#table-orders-body").html("<tr><td colspan=\"9\">Could not load donation orders.</td></tr>");
            setMessageController("msg-orders", getApiErrorMessageController(data, "Could not load donation orders. Please try again."), "alert-danger");
        }
    });
}

/* Deletes an account while preserving its historical donation pledges. */
function deleteUserController(buttonElement) {
    if (!isAuthenticatedSessionController() || localStorage.getItem("role") != "admin") {
        setMessageController("msg-users-action", "Only administrators can delete accounts.", "alert-danger");
        return;
    }
    if (buttonElement.prop("disabled")) {
        return;
    }

    let userId = buttonElement.attr("data-userid");
    if (userId == undefined || userId == "") {
        setMessageController("msg-users-action", "The selected account ID is missing.", "alert-danger");
        return;
    }
    if (!confirm("Delete this account? Its donation pledges will be preserved and shown as Guest / Unlinked.")) {
        return;
    }

    $("#input-delete-user-token").val(localStorage.getItem("token"));
    $("#input-delete-user-id").val(userId);
    let the_serialized_data = $("#form-delete-user").serialize();
    $("#input-delete-user-token").val("");
    $("#input-delete-user-id").val("");
    let deleteUserUrl = endpoint + "/user?" + the_serialized_data;
    console.log(the_serialized_data.replace(/token=[^&]*/g, "token=[REDACTED]"));
    buttonElement.prop("disabled", true);
    buttonElement.html("Deleting...");
    $.ajax({
        "url": deleteUserUrl,
        "method": "DELETE",
        "success": function(results) {
            console.log(results);
            if (typeof results != "string" || results == "") {
                buttonElement.prop("disabled", false);
                buttonElement.html("Delete");
                setMessageController("msg-users-action", "The server did not confirm the account deletion.", "alert-danger");
                return;
            }

            if (String(userId) == String(localStorage.getItem("userid"))) {
                clearEntryIdentityController();
                users = [];
                orders = [];
                $("#table-users-body").html("");
                $("#table-orders-body").html("");
                $(".secured").removeClass("unlocked");
                $(".secured").addClass("locked");
                updateAuthButtonsController();
                showContentController("login", "replace");
                setMessageController("msg-login", "Your account was deleted. Log in with another administrator account.", "alert-success");
                return;
            }

            setMessageController("msg-users-action", "Account deleted. Its donation pledges were preserved as Guest / Unlinked.", "alert-success");
            renderAdminUsersController();
            renderRecentOrdersController();
        },
        "error": function(data) {
            console.log(data.responseText);
            buttonElement.prop("disabled", false);
            buttonElement.html("Delete");
            setMessageController("msg-users-action", getApiErrorMessageController(data, "Could not delete the account. Please try again."), "alert-danger");
        }
    });
}

/* Permanently deletes a donation pledge and its items. */
function deleteOrderController(buttonElement) {
    if (!isAuthenticatedSessionController() || localStorage.getItem("role") != "admin") {
        setMessageController("msg-orders-action", "Only administrators can delete donation pledges.", "alert-danger");
        return;
    }
    if (buttonElement.prop("disabled")) {
        return;
    }

    let orderId = buttonElement.attr("data-orderid");
    if (orderId == undefined || orderId == "") {
        setMessageController("msg-orders-action", "The selected pledge ID is missing.", "alert-danger");
        return;
    }
    if (!confirm("Delete this donation pledge permanently? Its order and all items will be removed.")) {
        return;
    }

    $("#input-delete-order-token").val(localStorage.getItem("token"));
    $("#input-delete-order-id").val(orderId);
    let the_serialized_data = $("#form-delete-order").serialize();
    $("#input-delete-order-token").val("");
    $("#input-delete-order-id").val("");
    let deleteOrderUrl = endpoint + "/orders?" + the_serialized_data;
    console.log(the_serialized_data.replace(/token=[^&]*/g, "token=[REDACTED]"));
    buttonElement.prop("disabled", true);
    buttonElement.html("Deleting...");
    $.ajax({
        "url": deleteOrderUrl,
        "method": "DELETE",
        "success": function(results) {
            console.log(results);
            if (typeof results != "string" || results == "") {
                buttonElement.prop("disabled", false);
                buttonElement.html("Delete");
                setMessageController("msg-orders-action", "The server did not confirm the pledge deletion.", "alert-danger");
                return;
            }

            setMessageController("msg-orders-action", "Donation pledge and its items were deleted.", "alert-success");
            renderRecentOrdersController();
        },
        "error": function(data) {
            console.log(data.responseText);
            buttonElement.prop("disabled", false);
            buttonElement.html("Delete");
            setMessageController("msg-orders-action", getApiErrorMessageController(data, "Could not delete the donation pledge. Please try again."), "alert-danger");
        }
    });
}

/* Opens the shared form for adding or editing a database inventory item. */
function openInventoryFormController(itemId) {
    if (!isAuthenticatedSessionController() || localStorage.getItem("role") != "admin") {
        setMessageController("msg-inventory", "Only administrators can add or edit inventory items.", "alert-danger");
        return;
    }
    if (isInventoryWriteInProgress || !inventoryLoaded) {
        setMessageController("msg-inventory", "Wait for inventory to finish loading before making changes.", "alert-info");
        return;
    }

    $("#form-inventory-item").trigger("reset");
    $("#input-inventory-item-id").removeAttr("name");
    $("#input-inventory-item-id").val("");
    editingInventoryItemId = "";

    if (itemId != "") {
        let item = findInventoryItemController(itemId);
        if (!item) {
            setMessageController("msg-inventory", "The inventory item could not be found.", "alert-danger");
            return;
        }

        editingInventoryItemId = String(item["itemId"]);
        $("#input-inventory-item-id").attr("name", "itemId");
        $("#input-inventory-item-id").val(editingInventoryItemId);
        $("#input-inventory-item-name").val(item["itemName"]);
        $("#select-inventory-item-category").val(item["category"]);
        $("#input-inventory-item-size-age").val(item["sizeAge"]);
        $("#input-inventory-item-stock").val(item["quantityInStock"]);
        $("#input-inventory-item-target").val(item["targetQuantity"]);
        $("#input-inventory-item-price").val(item["price"]);
        $("#input-inventory-item-description").val(item["description"]);
        $("#heading-inventory-form").html("Edit Inventory Item");
        $("#btn-save-inventory-item").html("Save Changes");
    } else {
        $("#heading-inventory-form").html("Add New Item");
        $("#btn-save-inventory-item").html("Save Item");
    }

    setMessageController("msg-inventory", "", "");
    $("#div-inventory-form").show();
    if (editingInventoryItemId != "") {
        $("#div-inventory-form").get(0).scrollIntoView({"behavior": "smooth", "block": "start"});
        $("#input-inventory-item-name").trigger("focus");
    }
}

/* Closes and resets the shared inventory form. */
function cancelInventoryFormController() {
    if (isInventoryWriteInProgress) {
        return;
    }
    $("#div-inventory-form").hide();
    $("#form-inventory-item").trigger("reset");
    $("#input-inventory-item-id").removeAttr("name");
    $("#input-inventory-item-id").val("");
    editingInventoryItemId = "";
    setInventoryWriteStateController(false);
}

/* Validates and saves an admin's new or edited inventory item through the API. */
function saveInventoryFormController() {
    if (!isAuthenticatedSessionController() || localStorage.getItem("role") != "admin") {
        setMessageController("msg-inventory", "Only administrators can add or edit inventory items.", "alert-danger");
        return;
    }
    if (isInventoryWriteInProgress) {
        return;
    }

    let itemName = String($("#input-inventory-item-name").val()).trim();
    let category = String($("#select-inventory-item-category").val()).trim();
    let sizeAge = String($("#input-inventory-item-size-age").val()).trim();
    let stockValue = $("#input-inventory-item-stock").val();
    let targetValue = $("#input-inventory-item-target").val();
    let priceValue = $("#input-inventory-item-price").val();
    let description = String($("#input-inventory-item-description").val()).trim();

    if (itemName == "" || category == "" || sizeAge == "" || stockValue == "" || targetValue == "" || priceValue == "") {
        setMessageController("msg-inventory", "Enter an item name, category, size/age, stock quantity, target quantity, and estimated price.", "alert-danger");
        return;
    }

    let newStock = Number(stockValue);
    let newTarget = Number(targetValue);
    let newPrice = Number(priceValue);
    if (!isFinite(newStock) || Math.floor(newStock) != newStock || newStock < 0) {
        setMessageController("msg-inventory", "Quantity in stock must be a nonnegative whole number.", "alert-danger");
        return;
    }
    if (!isFinite(newTarget) || Math.floor(newTarget) != newTarget || newTarget < 1) {
        setMessageController("msg-inventory", "Target quantity must be a positive whole number.", "alert-danger");
        return;
    }
    if (!isFinite(newPrice) || newPrice < 0 || !/^\d+(\.\d{1,2})?$/.test(String(priceValue))) {
        setMessageController("msg-inventory", "Estimated price must be nonnegative and have no more than two decimal places.", "alert-danger");
        return;
    }

    if (description == "") {
        setMessageController("msg-inventory", "Enter a description for the inventory item.", "alert-danger");
        return;
    }

    let requestMethod = "POST";
    let successMessage = "New wishlist item was added.";
    if (editingInventoryItemId != "") {
        let item = findInventoryItemController(editingInventoryItemId);
        if (!item) {
            setMessageController("msg-inventory", "The inventory item could not be found. Refresh the list and try again.", "alert-danger");
            return;
        }
        requestMethod = "PUT";
        successMessage = escapeHtml(itemName) + " was updated.";
    }

    $("#input-inventory-item-token").val(localStorage.getItem("token"));
    if (editingInventoryItemId != "") {
        $("#input-inventory-item-id").attr("name", "itemId");
        $("#input-inventory-item-id").val(editingInventoryItemId);
    } else {
        $("#input-inventory-item-id").removeAttr("name");
        $("#input-inventory-item-id").val("");
    }
    let the_serialized_data = $("#form-inventory-item").serialize();
    $("#input-inventory-item-token").val("");
    console.log(the_serialized_data.replace(/token=[^&]*/g, "token=[REDACTED]"));
    setInventoryWriteStateController(true);
    $.ajax({
        "url": endpoint + "/inventory",
        "method": requestMethod,
        "data": the_serialized_data,
        "success": function(results) {
            console.log(results);
            if (!Array.isArray(results) || results.length != 1 || !results[0] || results[0]["itemId"] == undefined) {
                setInventoryWriteStateController(false);
                setMessageController("msg-inventory", "The server did not confirm the inventory change. Refresh the inventory before retrying.", "alert-danger");
                return;
            }

            loadInventoryController(function() {
                setInventoryWriteStateController(false);
                cancelInventoryFormController();
                setMessageController("msg-inventory", successMessage, "alert-success");
            }, function() {
                setInventoryWriteStateController(false);
                setMessageController("msg-inventory", "The item was saved, but the inventory could not be refreshed. Reload the page to verify the change.", "alert-danger");
            });
        },
        "error": function(data) {
            console.log(data.responseText);
            setInventoryWriteStateController(false);
            setMessageController("msg-inventory", getApiErrorMessageController(data, "Could not save the inventory item. Please try again."), "alert-danger");
        }
    });
}

/* Deletes an inventory item without changing historical order snapshots. */
function deleteInventoryController(buttonElement) {
    if (!isAuthenticatedSessionController() || localStorage.getItem("role") != "admin") {
        setMessageController("msg-inventory", "Only administrators can delete inventory items.", "alert-danger");
        return;
    }
    if (isInventoryWriteInProgress) {
        return;
    }

    let itemId = String(buttonElement.attr("data-itemid") || "");
    let item = findInventoryItemController(itemId);
    if (itemId == "" || !item) {
        setMessageController("msg-inventory", "The selected inventory item could not be found. Refresh the list and try again.", "alert-danger");
        return;
    }
    if (!confirm("Delete " + item["itemName"] + "? Historical donation order snapshots will be preserved.")) {
        return;
    }

    $("#input-delete-inventory-token").val(localStorage.getItem("token"));
    $("#input-delete-inventory-id").val(itemId);
    let the_serialized_data = $("#form-delete-inventory").serialize();
    $("#input-delete-inventory-token").val("");
    $("#input-delete-inventory-id").val("");
    let deleteInventoryUrl = endpoint + "/inventory?" + the_serialized_data;
    console.log(the_serialized_data.replace(/token=[^&]*/g, "token=[REDACTED]"));
    let editingDeletedItem = editingInventoryItemId == itemId;
    setInventoryWriteStateController(true);
    buttonElement.html("Deleting...");
    $.ajax({
        "url": deleteInventoryUrl,
        "method": "DELETE",
        "success": function(results) {
            console.log(results);
            if (typeof results != "string" || results == "") {
                setInventoryWriteStateController(false);
                buttonElement.html("Delete");
                setMessageController("msg-inventory", "The server did not confirm the inventory deletion.", "alert-danger");
                return;
            }

            loadInventoryController(function() {
                setInventoryWriteStateController(false);
                if (editingDeletedItem) {
                    cancelInventoryFormController();
                }
                setMessageController("msg-inventory", "Inventory item deleted. Historical donation order snapshots were preserved.", "alert-success");
            }, function() {
                setInventoryWriteStateController(false);
                if (editingDeletedItem) {
                    cancelInventoryFormController();
                }
                setMessageController("msg-inventory", "The item was deleted, but inventory could not be refreshed. Reload the page to verify the change.", "alert-danger");
            });
        },
        "error": function(data) {
            console.log(data.responseText);
            setInventoryWriteStateController(false);
            buttonElement.html("Delete");
            setMessageController("msg-inventory", getApiErrorMessageController(data, "Could not delete the inventory item. Please try again."), "alert-danger");
        }
    });
}

/* Returns true only after a guest or authenticated entry path was completed. */
function hasEntrySessionController() {
    if (localStorage.getItem("entryMode") == "guest" && localStorage.getItem("role") == "guest") {
        return true;
    }
    if (localStorage.getItem("entryMode") == "authenticated" && localStorage.getItem("token") != null && localStorage.getItem("token") != "" && (localStorage.getItem("role") == "customer" || localStorage.getItem("role") == "admin")) {
        return true;
    }
    return false;
}

/* Clears identity and entry state without touching saved wishlist data. */
function clearEntryIdentityController() {
    localStorage.removeItem("token");
    localStorage.removeItem("userid");
    localStorage.removeItem("role");
    localStorage.removeItem("entryMode");
    localStorage.removeItem("donorName");
    localStorage.removeItem("donorEmail");
}

/* Updates navigation controls based on the current entry session. */
function updateAuthButtonsController() {
    updatePublicNavigationController(currentPageName);
}

/* Highlights the selected page in the shared admin navigation. */
function updateAdminNavigationController(pageName) {
    $(".admin-page-link").removeClass("btn-hope");
    $(".admin-page-link").addClass("btn-outline-hope");
    $(".admin-page-link").removeAttr("aria-current");

    let activeButtonId = "btn-admin-inventory";
    if (pageName == "admin-users") {
        activeButtonId = "btn-admin-users";
    } else if (pageName == "admin-orders") {
        activeButtonId = "btn-admin-orders";
    }
    $("#" + activeButtonId).removeClass("btn-outline-hope");
    $("#" + activeButtonId).addClass("btn-hope");
    $("#" + activeButtonId).attr("aria-current", "page");
}

/* Shows the requested page and records it in the browser's page history. */
function showContentController(pageName, historyAction) {
    let requestedPageName = pageName;
    $(".content-wrapper").hide();
    let isAdminPage = false;
    if (pageName == "admin-users" || pageName == "admin-orders" || pageName == "admin-inventory") {
        isAdminPage = true;
    }

    if (isAuthenticatedSessionController() && localStorage.getItem("role") == "admin" && !isAdminPage) {
        pageName = "admin-inventory";
        isAdminPage = true;
    }

    if (pageName != "welcome" && pageName != "signup" && pageName != "login" && pageName != "contact" && !hasEntrySessionController()) {
        $("#div-admin-navigation").hide();
        $("#div-welcome").show();
        let fallbackHistoryAction = historyAction;
        if (fallbackHistoryAction == "none") {
            fallbackHistoryAction = "replace";
        }
        updatePageHistoryController("welcome", fallbackHistoryAction);
        if (pageName == "public") {
            setMessageController("msg-welcome", "Log in, sign up, or continue as a guest before viewing the donation catalog.", "alert-info");
        }
        return;
    }

    if (isAdminPage) {
        if (!isAuthenticatedSessionController() || localStorage.getItem("role") != "admin") {
            $("#div-admin-navigation").hide();
            if (hasEntrySessionController()) {
                $("#div-public").show();
                renderCatalog();
                setMessageController("msg-catalog", "Admin pages are available to admin users only.", "alert-danger");
                let fallbackHistoryAction = historyAction;
                if (fallbackHistoryAction == "none") {
                    fallbackHistoryAction = "replace";
                }
                updatePageHistoryController("public", fallbackHistoryAction);
            } else {
                $("#div-welcome").show();
                let fallbackHistoryAction = historyAction;
                if (fallbackHistoryAction == "none") {
                    fallbackHistoryAction = "replace";
                }
                updatePageHistoryController("welcome", fallbackHistoryAction);
            }
            return;
        }

        $(".secured").removeClass("locked");
        $(".secured").addClass("unlocked");
        $("#div-admin-navigation").show();
        if (historyAction == "none" && pageName != requestedPageName) {
            historyAction = "replace";
        }
        updatePageHistoryController(pageName, historyAction);
        updateAdminNavigationController(pageName);
        if (pageName == "admin-users") {
            $("#div-admin-users").show();
            renderAdminUsersController();
        } else if (pageName == "admin-orders") {
            $("#div-admin-orders").show();
            renderRecentOrdersController();
        } else if (pageName == "admin-inventory") {
            $("#div-admin-inventory").show();
            loadInventoryController();
        }
        return;
    }

    $("#div-admin-navigation").hide();
    if (historyAction == "none" && pageName != requestedPageName) {
        historyAction = "replace";
    }
    updatePageHistoryController(pageName, historyAction);
    if (pageName == "cart") {
        $("#div-cart").show();
        renderCart();
    } else if (pageName == "signup") {
        $("#div-signup").show();
    } else if (pageName == "login") {
        $("#input-username").val("");
        $("#input-password").val("");
        $("#div-login").show();
    } else if (pageName == "welcome") {
        $("#div-welcome").show();
        setMessageController("msg-welcome", "", "");
    } else if (pageName == "contact") {
        $("#div-contact").show();
    } else {
        $("#div-public").show();
        loadInventoryController();
    }
}

/* Starts a guest session and returns to public content. */
function continueAsGuestController() {
    clearEntryIdentityController();
    localStorage.setItem("role", "guest");
    localStorage.setItem("entryMode", "guest");
    $("#div-order-form").hide();
    $("#div-order-auth-prompt").hide();
    $("#div-order-confirmation").hide();
    $("#msg-order-confirmation").html("");
    $("#input-order-name").val("");
    $("#input-order-email").val("");
    $("#input-order-token").val("");
    $("#input-order-items").val("");
    updateAuthButtonsController();
    showContentController("public");
}

/* Validates account fields and creates a standard user through the API. */
function createAccountController() {
    $("#msg-create-account").html("");
    $("#msg-create-account").removeClass();

    let fname = $("#input-create-fname").val();
    let lname = $("#input-create-lname").val();
    let username = $("#input-create-username").val();
    let password = $("#input-create-password").val();
    let confirmPassword = $("#input-confirm-password").val();
    if (fname == "" || lname == "" || username == "" || password == "" || confirmPassword == "") {
        setMessageController("msg-create-account", "Please complete every field.", "alert-danger");
        return;
    }
    if (password != confirmPassword) {
        setMessageController("msg-create-account", "The passwords do not match.", "alert-danger");
        return;
    }

    let the_serialized_data = $("#form-create-account").serialize();
    console.log(the_serialized_data.replace(/password=[^&]*/g, "password=[REDACTED]"));
    $.ajax({
        "url": endpoint + "/register",
        "method": "POST",
        "data": the_serialized_data,
        "success": function(results) {
            console.log(results);
            if (!results || results.length == 0) {
                setMessageController("msg-create-account", "Account creation failed.", "alert-danger");
                return;
            }
            $("#input-create-fname").val("");
            $("#input-create-lname").val("");
            $("#input-create-username").val("");
            $("#input-create-password").val("");
            $("#input-confirm-password").val("");
            $("#msg-create-account").html("");
            $("#msg-create-account").removeClass();
            showContentController("login");
            setMessageController("msg-login", "Your account was created. Log in to view the wishlist.", "alert-success");
        },
        "error": function(data) {
            console.log(data.responseText);
            setMessageController("msg-create-account", getApiErrorMessageController(data, "Account creation failed. The username may already be in use."), "alert-danger");
        }
    });
}

/* Logs in through the documented API and opens the public or admin page. */
function loginController() {
    $("#msg-login").html("");
    $("#msg-login").removeClass();

    let username = $("#input-username").val();
    let password = $("#input-password").val();
    if (username == "" || password == "") {
        setMessageController("msg-login", "The user name and password are both required.", "alert-danger");
        return;
    }

    let the_serialized_data = $("#form-login").serialize();
    console.log(the_serialized_data.replace(/password=[^&]*/g, "password=[REDACTED]"));
    $.ajax({
        "url": endpoint + "/login",
        "method": "POST",
        "data": the_serialized_data,
        /* Handles a successful response from the documented login route. */
        "success": function(results) {
            if (!results || results.length == 0 || !results[0]["lasttoken"]) {
                setMessageController("msg-login", "Login failed. Please check your username and password.", "alert-danger");
                return;
            }

            $("#input-password").val("");
            console.log({
                "userid": results[0]["userid"],
                "username": results[0]["username"],
                "fname": results[0]["fname"],
                "lname": results[0]["lname"],
                "isadmin": results[0]["isadmin"]
            });
            localStorage.setItem("token", results[0]["lasttoken"]);
            localStorage.setItem("userid", results[0]["userid"]);
            let donorName = String(results[0]["fname"] || "") + " " + String(results[0]["lname"] || "");
            donorName = donorName.trim();
            if (donorName != "") {
                localStorage.setItem("donorName", donorName);
            }

            let role = "customer";
            if (results[0]["isadmin"] == "Y") {
                role = "admin";
            }
            localStorage.setItem("role", role);
            localStorage.setItem("entryMode", "authenticated");
            localStorage.removeItem("donorEmail");
            if (donorName == "") {
                localStorage.removeItem("donorName");
            }
            $("#div-order-auth-prompt").hide();
            updateAuthButtonsController();
            if (role == "admin") {
                    showContentController("admin-inventory");
            } else {
                showContentController("public");
            }
        },
        /* Displays a login error returned by the API. */
        "error": function(data) {
            console.log(data.responseText);
            setMessageController("msg-login", getApiErrorMessageController(data, "Login failed. Please check your username and password."), "alert-danger");
        }
    });
}

/* Clears identity and entry state, then returns to the welcome page. */
function logoutController() {
    clearEntryIdentityController();
    users = [];
    orders = [];
    $("#table-users-body").html("");
    $("#table-orders-body").html("");
    $("#div-order-form").hide();
    $("#div-order-auth-prompt").hide();
    $("#div-order-confirmation").hide();
    $("#msg-order-confirmation").html("");
    $("#input-username").val("");
    $("#input-password").val("");
    $("#input-order-name").val("");
    $("#input-order-email").val("");
    $("#input-order-token").val("");
    $("#input-order-items").val("");
    $(".secured").removeClass("unlocked");
    $(".secured").addClass("locked");
    updateAuthButtonsController();
    showContentController("welcome", "replace");
}

/* Initializes saved data, the first page, and all navigation and form handlers. */
$(document).ready(function() {
    $(".secured").removeClass("unlocked");
    $(".secured").addClass("locked");
    cart = readStoredArrayController("cart", "msg-cart");

    if (localStorage.getItem("entryMode") == "guest") {
        clearEntryIdentityController();
        localStorage.setItem("role", "guest");
        localStorage.setItem("entryMode", "guest");
    } else if (localStorage.getItem("entryMode") != "authenticated" || localStorage.getItem("token") == null || localStorage.getItem("token") == "" || (localStorage.getItem("role") != "customer" && localStorage.getItem("role") != "admin")) {
        clearEntryIdentityController();
    }

    updateAuthButtonsController();
    updateCartCountController();

    if (hasEntrySessionController() && localStorage.role == "admin") {
        showContentController("admin-inventory", "replace");
    } else if (hasEntrySessionController()) {
        showContentController("public", "replace");
    } else {
        showContentController("welcome", "replace");
    }

    /* Opens the selected public page. */
    $(".public-nav-link").on("click", function(event) {
        event.preventDefault();
        showContentController($(this).attr("data-page"));
    });

    /* Returns the brand link to the public home page. */
    $(".brand-lockup").on("click", function(event) {
        event.preventDefault();
        if (isAuthenticatedSessionController() && localStorage.getItem("role") == "admin") {
            showContentController("admin-inventory");
        } else {
            showContentController("welcome");
        }
    });

    /* Opens login from the welcome page. */
    $("#btn-welcome-login").on("click", function() {
        showContentController("login");
    });

    /* Opens registration from the welcome page. */
    $("#btn-welcome-signup").on("click", function() {
        showContentController("signup");
    });

    /* Opens login from the guest navigation without changing the saved cart. */
    $("#btn-guest-login").on("click", function() {
        showContentController("login");
    });

    /* Opens signup from the guest navigation without changing the saved cart. */
    $("#btn-guest-signup").on("click", function() {
        showContentController("signup");
    });

    /* Returns either authentication form to the welcome page. */
    $(".btn-back-welcome").on("click", function() {
        showContentController("welcome");
    });

    /* Opens the donation cart. */
    $("#btn-show-cart").on("click", function() {
        showContentController("cart");
    });

    /* Starts a guest session and returns to the public page. */
    $("#btn-continue-guest").on("click", function() {
        continueAsGuestController();
    });

    /* Registers the visitor through the signup controller. */
    $("#form-create-account").on("submit", function(event) {
        event.preventDefault();
        createAccountController();
    });

    /* Submits the login form through the login controller. */
    $("#form-login").on("submit", function(event) {
        event.preventDefault();
        loginController();
    });

    /* Refreshes catalog items when the category filter changes. */
    $("#select-category").on("change", function() {
        renderCatalog();
    });

    /* Refreshes catalog items when the sort order changes. */
    $("#select-sort").on("change", function() {
        renderCatalog();
    });

    /* Opens the donation order form. */
    $("#btn-show-order-form").on("click", function() {
        showOrderFormController();
    });

    /* Opens login while preserving the saved cart. */
    $("#btn-order-login").on("click", function() {
        $("#div-order-auth-prompt").hide();
        showContentController("login");
    });

    /* Opens signup while preserving the saved cart. */
    $("#btn-order-signup").on("click", function() {
        $("#div-order-auth-prompt").hide();
        showContentController("signup");
    });

    /* Submits the donation pledge without collecting payment information. */
    $("#form-place-order").on("submit", function(event) {
        event.preventDefault();
        placeOrderController();
    });

    /* Returns from the cart to public catalog content. */
    $("#btn-continue-shopping").on("click", function() {
        showContentController("public");
    });

    /* Ends the current session. */
    $("#btn-logout").on("click", function() {
        logoutController();
    });

    /* Returns to the previous page in browser history. */
    $("#btn-go-back").on("click", function() {
        goBackController();
    });

    /* Renders the page selected by browser Back or Forward. */
    $(window).on("popstate", function(event) {
        handleBrowserHistoryController(event.originalEvent.state);
    });

    /* Sends account deletion clicks through the admin controller. */
    $("#table-users-body").on("click", ".btn-delete-user", function() {
        deleteUserController($(this));
    });

    /* Sends pledge deletion clicks through the admin controller. */
    $("#table-orders-body").on("click", ".btn-delete-order", function() {
        deleteOrderController($(this));
    });

    /* Opens the form for a new administrator-managed item. */
    $("#btn-add-inventory-item").on("click", function() {
        openInventoryFormController("");
    });

    /* Opens the form with the selected inventory item. */
    $("#table-inventory-body").on("click", ".btn-edit-inventory", function() {
        openInventoryFormController($(this).attr("data-itemid"));
    });

    /* Deletes the selected database inventory item. */
    $("#table-inventory-body").on("click", ".btn-delete-inventory", function() {
        deleteInventoryController($(this));
    });

    /* Saves the new or edited inventory item. */
    $("#form-inventory-item").on("submit", function(event) {
        event.preventDefault();
        saveInventoryFormController();
    });

    /* Closes the inventory form without saving. */
    $("#btn-cancel-inventory-item").on("click", function() {
        cancelInventoryFormController();
    });

    /* Switches between the admin dashboard and its three management pages. */
    $(".admin-page-link").on("click", function() {
        showContentController($(this).attr("data-page"));
    });
});
