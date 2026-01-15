// 首页交互功能
document.addEventListener('DOMContentLoaded', function() {
    // 图片轮播功能
    initImageCarousel();
    
    // 滚动检测和卡片动画
    initScrollAnimation();
    
    // 滚动指示器点击事件
    initScrollIndicator();
});

// 滚动指示器点击功能（已在initScrollAnimation中处理）
function initScrollIndicator() {
    // 功能已合并到initScrollAnimation中
}

// 图片轮播功能
function initImageCarousel() {
    const slides = document.querySelectorAll('.carousel-slide');
    let currentSlide = 0;
    
    // 自动轮播，每5秒切换一次
    setInterval(() => {
        // 隐藏当前图片
        slides[currentSlide].classList.remove('active');
        
        // 切换到下一张
        currentSlide = (currentSlide + 1) % slides.length;
        
        // 显示新图片
        slides[currentSlide].classList.add('active');
    }, 5000); // 5秒切换
}

// 滚动检测和卡片动画
function initScrollAnimation() {
    const heroSection = document.getElementById('heroSection');
    const cardContainer = document.getElementById('cardContainer');
    const mainContent = document.getElementById('mainContent');
    const scrollIndicator = document.querySelector('.scroll-indicator');
    
    let hasScrolled = false;
    let isAnimating = false;
    
    // 触发卡片上移的函数
    function triggerCardAnimation() {
        if (isAnimating) return;
        isAnimating = true;
        hasScrolled = true;
        
        // 添加动画类，让卡片覆盖到图片位置
        cardContainer.classList.add('cards-center-animation');
        mainContent.classList.add('content-center-animation');
        
        // 隐藏滚动指示器
        if (scrollIndicator) {
            scrollIndicator.style.opacity = '0';
            scrollIndicator.style.pointerEvents = 'none';
        }
        
        // 平滑滚动到顶部，让卡片覆盖图片
        setTimeout(() => {
            window.scrollTo({
                top: 0,
                behavior: 'smooth'
            });
        }, 100);
        
        // 动画完成后，保持状态
        setTimeout(() => {
            // 确保卡片和背景保持显示
            cardContainer.style.position = 'fixed';
            cardContainer.style.top = '50%';
            cardContainer.style.left = '50%';
            cardContainer.style.transform = 'translate(-50%, -50%)';
            cardContainer.style.zIndex = '100';
            cardContainer.style.opacity = '1';
            
            isAnimating = false; // 允许后续操作，但保持hasScrolled状态
        }, 1000);
    }
    
    // 重置函数
    function resetCardAnimation() {
        if (!isAnimating) return;
        isAnimating = false;
        hasScrolled = false;
        
        cardContainer.classList.remove('cards-center-animation');
        mainContent.classList.remove('content-center-animation');
        
        // 显示滚动指示器
        if (scrollIndicator) {
            scrollIndicator.style.opacity = '1';
            scrollIndicator.style.pointerEvents = 'auto';
        }
    }
    
    // 滚动事件监听
    window.addEventListener('scroll', function() {
        const scrollY = window.scrollY || window.pageYOffset;
        const heroHeight = heroSection.offsetHeight;
        const titleHeight = document.querySelector('.title-header').offsetHeight;
        
        // 当滚动超过Hero区域高度的20%时，触发卡片上移动画
        if (scrollY > (heroHeight + titleHeight) * 0.2 && !hasScrolled) {
            triggerCardAnimation();
        }
        
        // 只有当滚动到非常顶部（接近0）时才重置，避免频繁触发
        // 移除自动重置，让卡片保持显示状态
        // if (scrollY < 10 && hasScrolled) {
        //     resetCardAnimation();
        // }
    });
    
    // 点击滚动指示器触发动画
    if (scrollIndicator) {
        scrollIndicator.addEventListener('click', function() {
            triggerCardAnimation();
        });
    }
    
    // 点击Hero区域也可以触发（除了滚动指示器）
    heroSection.addEventListener('click', function(e) {
        if (e.target !== scrollIndicator && !scrollIndicator.contains(e.target)) {
            triggerCardAnimation();
        }
    });
    
    // 初始状态：卡片在下方
    cardContainer.style.opacity = '0';
    cardContainer.style.transform = 'translateY(100px)';
    
    // 页面加载后淡入
    setTimeout(() => {
        cardContainer.style.transition = 'opacity 0.8s ease, transform 0.8s ease';
        cardContainer.style.opacity = '1';
        cardContainer.style.transform = 'translateY(0)';
    }, 300);
}

