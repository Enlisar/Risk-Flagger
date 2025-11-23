// Pricing page functionality
document.addEventListener('DOMContentLoaded', function() {
    const pricingButtons = document.querySelectorAll('.pricing-button');
    let selectedPlan = null;

    pricingButtons.forEach(button => {
        button.addEventListener('click', function() {
            const planName = this.getAttribute('data-plan');
            
            // Remove selected class from all buttons
            pricingButtons.forEach(btn => {
                btn.classList.remove('selected');
            });
            
            // Add selected class to clicked button (except featured and enterprise)
            if (!this.classList.contains('pricing-button-featured') && 
                !this.classList.contains('pricing-button-enterprise')) {
                this.classList.add('selected');
            }
            
            selectedPlan = planName;
            console.log(`${planName} selected`);
            
            // You can add additional functionality here, like:
            // - Redirect to checkout
            // - Show a modal
            // - Send analytics event
        });
    });

    // Smooth scroll for anchor links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
});

