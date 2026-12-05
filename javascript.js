
/*=====================================
ABOUT PAGE SCRIPT
=======================================*/

document.addEventListener("DOMContentLoaded", () => {
  const testimonialTrack = document.querySelector(".testimonial-grid");
  const previousButton = document.querySelector(".testimonial-prev");
  const nextButton = document.querySelector(".testimonial-next");

  if (testimonialTrack && previousButton && nextButton) {
    const getScrollAmount = () => {
      const card = testimonialTrack.querySelector(".testimonial-card");
      if (!card) return testimonialTrack.clientWidth;

      const trackStyles = window.getComputedStyle(testimonialTrack);
      return card.getBoundingClientRect().width + parseFloat(trackStyles.columnGap || trackStyles.gap || 0);
    };

    const updateControls = () => {
      const maxScroll = testimonialTrack.scrollWidth - testimonialTrack.clientWidth;
      previousButton.disabled = testimonialTrack.scrollLeft <= 1;
      nextButton.disabled = testimonialTrack.scrollLeft >= maxScroll - 1;
    };

    previousButton.addEventListener("click", () => {
      testimonialTrack.scrollBy({ left: -getScrollAmount(), behavior: "smooth" });
    });

    nextButton.addEventListener("click", () => {
      testimonialTrack.scrollBy({ left: getScrollAmount(), behavior: "smooth" });
    });

    testimonialTrack.addEventListener("scroll", updateControls);
    window.addEventListener("resize", updateControls);
    updateControls();
  }

  // Get the current page's file name, e.g. "about.html"
  let current = location.pathname.split("/").pop();

  // If the URL ends with "/" (like the homepage), treat it as index.html
  if (current === "") current = "index.html";

  document.querySelectorAll("nav ul li a, .subnav ul li a").forEach(link => {
    // Get just the file name from each link's href
    const linkPage = link.getAttribute("href").split("/").pop();

    if (linkPage === current) {
      link.classList.add("active");
    }
  });
});








/*====================================
SHOP PAGE SCRIPT
======================================*/

let cart = [];
let cartNoticeTimer;

function saveCart() {
  localStorage.setItem("cart", JSON.stringify(cart));
}

function formatPrice(amount, currency) {
  return currency === "KSH"
    ? `KSH ${amount.toLocaleString("en-KE")}`
    : `$${amount.toFixed(2)}`;
}

function loadCart() {
  const savedCart = localStorage.getItem("cart");
  cart = savedCart ? JSON.parse(savedCart) : [];

  if (!Array.isArray(cart)) {
    throw new TypeError("Saved cart data must be an array.");
  }

  cart = cart.map(item => ({
    ...item,
    quantity: Number(item.quantity) || 1,
    price: Number(item.price),
    subtotal: Number(item.subtotal) || Number(item.price),
    currency: item.currency || "USD"
  }));
  updateCart();
}

function showCartNotice(product) {
  let notice = document.querySelector(".cart-notice");

  if (!notice) {
    notice = document.createElement("div");
    notice.className = "cart-notice";
    notice.setAttribute("role", "status");
    notice.setAttribute("aria-live", "polite");
    document.body.appendChild(notice);
  }

  notice.textContent = `${product} added to your cart.`;
  notice.classList.add("is-visible");
  window.clearTimeout(cartNoticeTimer);
  cartNoticeTimer = window.setTimeout(() => {
    notice.classList.remove("is-visible");
  }, 2500);
}

function addToCart(product, price, currency = "USD") {
  if (!product || !Number.isFinite(price) || price <= 0) {
    console.error("Could not add the product because its name or price is invalid.");
    return;
  }

  const existingItem = cart.find(item => item.product === product && item.currency === currency);

  if (existingItem) {
    existingItem.quantity += 1;
    existingItem.subtotal = Number((existingItem.subtotal + price).toFixed(2));
  } else {
    cart.push({ product, price, quantity: 1, subtotal: price, currency });
  }

  updateCart();
  showCartNotice(product);
}

function updateCart() {
  const cartItems = document.getElementById("cart-items");

  if (cartItems) {
    cartItems.replaceChildren();

    if (cart.length === 0) {
      const emptyMessage = document.createElement("li");
      emptyMessage.textContent = "Your cart is empty.";
      cartItems.appendChild(emptyMessage);
    }

    cart.forEach((item, index) => {
      const row = document.createElement("li");
      row.className = "cart-item";

      const description = document.createElement("span");
      description.textContent = `${item.product} × ${item.quantity} — ${formatPrice(item.subtotal, item.currency)}`;
      row.appendChild(description);

      const actions = document.createElement("span");
      actions.className = "cart-item-actions";

      [
        { action: "increase", label: "+", accessibleLabel: `Increase ${item.product} quantity` },
        { action: "decrease", label: "−", accessibleLabel: `Decrease ${item.product} quantity` },
        { action: "remove", label: "Remove", accessibleLabel: `Remove ${item.product}` }
      ].forEach(({ action, label, accessibleLabel }) => {
        const button = document.createElement("button");
        button.type = "button";
        button.dataset.cartAction = action;
        button.dataset.index = String(index);
        button.setAttribute("aria-label", accessibleLabel);
        button.textContent = label;
        actions.appendChild(button);
      });

      row.appendChild(actions);
      cartItems.appendChild(row);
    });
  }

  const subtotals = new Map();
  cart.forEach(item => {
    subtotals.set(item.currency, (subtotals.get(item.currency) || 0) + item.subtotal);
  });
  const subtotalText = subtotals.size
    ? Array.from(subtotals, ([currency, amount]) => formatPrice(amount, currency)).join(" + ")
    : "KSH 0";

  const subtotalElement = document.getElementById("cart-subtotal");
  if (subtotalElement) subtotalElement.textContent = subtotalText;

  const totalElement = document.getElementById("cart-total");
  if (totalElement) totalElement.textContent = subtotalText;

  saveCart();
}

document.addEventListener("DOMContentLoaded", () => {
  loadCart();

  document.addEventListener("click", event => {
    if (!(event.target instanceof Element)) return;

    const addButton = event.target.closest(".product-card button");
    if (addButton) {
      const productCard = addButton.closest(".product-card");
      const productName = productCard && productCard.querySelector("h3");
      const priceElement = productCard && productCard.querySelector("p:last-of-type");
      const priceText = priceElement ? priceElement.textContent : "";
      const price = Number(priceText.replace(/[^\d.]/g, ""));

      if (!productName || !Number.isFinite(price) || price <= 0) {
        console.error("Could not add the product because its name or price is missing.");
        return;
      }

      addToCart(productName.textContent.trim(), price, "KSH");
      return;
    }

    const cartActionButton = event.target.closest("[data-cart-action]");
    if (cartActionButton) {
      const index = Number(cartActionButton.dataset.index);
      const item = cart[index];
      if (!Number.isInteger(index) || !item) return;

      if (cartActionButton.dataset.cartAction === "increase") {
        item.quantity += 1;
        item.subtotal = Number((item.subtotal + item.price).toFixed(2));
      } else if (cartActionButton.dataset.cartAction === "decrease") {
        if (item.quantity > 1) {
          item.quantity -= 1;
          item.subtotal = Number((item.subtotal - item.price).toFixed(2));
        } else {
          cart.splice(index, 1);
        }
      } else if (cartActionButton.dataset.cartAction === "remove") {
        cart.splice(index, 1);
      } else {
        return;
      }

      updateCart();
    }
  });

  const clearCartButton = document.getElementById("clear-cart");
  if (clearCartButton) {
    clearCartButton.addEventListener("click", () => {
      cart = [];
      updateCart();
    });
  }

  const paymentOptions = document.querySelectorAll('input[name="payment"]');
  const paymentDetails = document.querySelectorAll("[data-payment-details]");

  if (paymentOptions.length && paymentDetails.length) {
    const updatePaymentDetails = () => {
      const selectedOption = document.querySelector('input[name="payment"]:checked');
      paymentDetails.forEach(details => {
        details.hidden = !selectedOption || details.dataset.paymentDetails !== selectedOption.value;
      });
    };

    paymentOptions.forEach(option => option.addEventListener("change", updatePaymentDetails));
    updatePaymentDetails();
  }
});


/*====================================
ORDER PAGE SCRIPT
======================================*/













/*====================================
BLOG PAGE SCRIPT
======================================*/

 function togglePost(id) {
  const post = document.getElementById(id);
  const button = event.target; // the button that was clicked

  if (post.style.display === "none") {
    post.style.display = "block";   // show the full content
    button.textContent = "Read Less"; // change button text
  } else {
    post.style.display = "none";    // hide it again
    button.textContent = "Read More"; // revert button text
  }
}













/*====================================
CONTACT PAGE SCRIPT
======================================*/    