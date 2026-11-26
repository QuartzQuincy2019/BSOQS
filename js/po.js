// 5 po.js
// 换页相关

const ADJACENT_RAGE = 3; //邻近页数范围为ADJACENT_RAGE
// 决定当前页面显示哪些博客
function divideBlogs(postsInOnePage) {
    //blogs已在bop.js启动时按日期降序排好序了
    //blog以一维数组形式呈现
    var totalPages = Math.ceil(blogs.length / postsInOnePage);
    var pageBlogs = [];// 二维数组，第一维是页数，第二维是该页的博客列表
    for (var i = 0; i < totalPages; i++) {
        pageBlogs.push(blogs.slice(i * postsInOnePage, (i + 1) * postsInOnePage));
    }
    return pageBlogs;
}

//生成选页按钮

//生成单个页数按钮
function generatePageButton(pageNumber) {
    let button = document.createElement("button");
    button.textContent = pageNumber;
    button.id = "pageButton_" + pageNumber;
    let listenerIn = button.addEventListener("mouseenter", (e) => {
        generatePageInfo(pageNumber);
    });
    let listenerOut = button.addEventListener("mouseleave", (e) => {
        generatePageInfo(currentPage);
    });
    let listenerClick = button.addEventListener("click", (e) => {
        switchToPage(pageNumber);
    });
    return button;
}

//生成分页省略号
function generatePageEllipsis() {
    let ellipsis = document.createElement("span");
    ellipsis.classList.add("pageEllipsis");
    ellipsis.textContent = "…";
    ellipsis.setAttribute("aria-hidden", "true");
    return ellipsis;
}


function renderPage(page) {
    if (searchActive) return;
    destination.innerHTML = "";
    pageBlogs = divideBlogs(POSTS_IN_ONE_PAGE);
    pageBlogs[page - 1].forEach(blog => {
        generateFoldedPost(blog);
        if (displayStatus[blog.id]) {//如果该博客的展开状态为true，则展开该博客
            unfoldPost(blog.id);
        }
    });
}

//使用MutableObserver监听页面变化，在更新按钮显示之后，为按钮添加和移除currentPageButton类
const currentPageButtonObserver = new MutationObserver(() => {
    generatePageInfo(currentPage);
    var pageButtonArea = document.getElementById("pageButtonArea");
    var buttons = pageButtonArea.getElementsByTagName("button");
    for (const button of buttons) {
        let pageNumber = Number(button.textContent);
        if (pageNumber === currentPage) {
            button.classList.add("currentPageButton");
        } else {
            button.classList.remove("currentPageButton");
        }
    }
});
currentPageButtonObserver.observe(document.getElementById("pageButtonArea"), { childList: true });
const pageButtonRenderObserver = new MutationObserver(() => {
    regeneratePageButtons();
});
pageButtonRenderObserver.observe(document.getElementById("BlogSpace"), { childList: true });



//根据当前页数显示按钮
function getTotalPageCount() {
    if (searchActive) {
        return Math.max(1, Math.ceil(searchResults.length / POSTS_IN_ONE_PAGE));
    }
    return Math.ceil(blogs.length / POSTS_IN_ONE_PAGE);
}

function regeneratePageButtons() {
    var pageButtonArea = document.getElementById("pageButtonArea");
    pageButtonArea.style.display = "";
    pageButtonArea.innerHTML = "";
    var totalPages = getTotalPageCount();
    if (totalPages < 1) return;

    //首尾页常驻，中间只显示当前页附近的页码
    var pages = [];
    for (let i = 1; i <= totalPages; i++) {
        if (
            i === 1 ||
            i === totalPages ||
            (i >= currentPage - ADJACENT_RAGE && i <= currentPage + ADJACENT_RAGE)
        ) {
            pages.push(i);
        }
    }

    var previousPage = 0;
    pages.forEach((pageNumber, index) => {
        //页码不连续时插入省略号
        if (previousPage && pageNumber - previousPage > 1) {
            pageButtonArea.appendChild(generatePageEllipsis());
        }

        let button = generatePageButton(pageNumber);
        if (pageNumber === 1) {
            button.classList.add("left-end");
        }
        if (pageNumber === totalPages) {
            button.classList.add("right-end");
        }
        //仅在省略号旁边保留原有的分段边框样式（首尾页保持端点样式）
        if (
            pageNumber !== 1 &&
            pageNumber !== totalPages &&
            previousPage &&
            pageNumber - previousPage > 1
        ) {
            button.classList.add("left-border");
        }
        let nextPage = pages[index + 1];
        if (
            pageNumber !== 1 &&
            pageNumber !== totalPages &&
            nextPage &&
            nextPage - pageNumber > 1
        ) {
            button.classList.add("right-border");
        }
        pageButtonArea.appendChild(button);
        previousPage = pageNumber;
    });
}

function getPageTimeSpan(pageNumber) {
    var dividedBlogs = divideBlogs(POSTS_IN_ONE_PAGE);
    var endDate = dividedBlogs[pageNumber - 1][0].date;
    var startDate = dividedBlogs[pageNumber - 1][dividedBlogs[pageNumber - 1].length - 1].date;
    return (startDate + " - " + endDate);
}

function getPagePostTitles(pageNumber) {
    var dividedBlogs = divideBlogs(POSTS_IN_ONE_PAGE);
    var titles = [];
    dividedBlogs[pageNumber - 1].forEach(blog => {
        titles.push(blog.title);
    });
    return titles;
}

function generatePageInfo(pageNumber) {
    var E_PageInfo = document.getElementById("PageInfo");
    E_PageInfo.innerHTML = "";
    if (searchActive) {
        var searchTotal = getTotalPageCount();
        var searchInfo1 = document.createElement("p");
        searchInfo1.id = "PageInfoTimeSpan";
        searchInfo1.innerHTML =
            "Search Page " + pageNumber + " / " + searchTotal + " | “" + searchQuery + "”";
        var searchInfo2 = document.createElement("p");
        searchInfo2.id = "PageInfoTitles";
        searchInfo2.innerHTML = searchResults
            .slice((pageNumber - 1) * POSTS_IN_ONE_PAGE, pageNumber * POSTS_IN_ONE_PAGE)
            .map(result => result.blog.title)
            .join(", &nbsp;&nbsp;&nbsp;");
        E_PageInfo.append(searchInfo1, searchInfo2);
        return;
    }
    var totalPages = getTotalPageCount();
    var info1 = document.createElement("p");
    info1.id = "PageInfoTimeSpan";
    info1.innerHTML = "Page " + pageNumber + " / " + totalPages + " | " + getPageTimeSpan(pageNumber);
    var info2 = document.createElement("p");
    info2.id = "PageInfoTitles";
    info2.innerHTML = getPagePostTitles(pageNumber).join(", &nbsp;&nbsp;&nbsp;");
    E_PageInfo.append(info1, info2);
}


renderPage(currentPage);


/**
 * 
 * @param {Set} _topics 
 * @returns 
 */
function filterBlogWithTopics(_topics) {
    let allBlogs = blogs;
    let filtered = [];
    filtered = allBlogs.filter(blog => {
        if (new Set(_topics).isSubsetOf(new Set(blog.topics))) {
            return true;
        } else {
            return false;
        }
    });
    return filtered;
}


// 封包换页函数，供外部调用
function switchToPage(pageNumber) {
    if (searchActive) {
        if (!searchResults.length) return;
        if (pageNumber < 1 || pageNumber > getTotalPageCount()) return;
        currentPage = pageNumber;
        renderSearchPage(pageNumber);
        document.getElementById("PostSearchArea").scrollIntoView({
            behavior: "smooth",
            block: "start",
        });
        return;
    }
    currentPage = pageNumber;
    generatePageInfo(currentPage);
    renderPage(currentPage);
    window.scrollTo({
        top: document.getElementById("MarqueeArea").offsetHeight + 36,
        behavior: 'smooth'
    });
}

window.addEventListener("keydown", (e) => {
    if (isTypingTarget(e.target) || e.isComposing) return;
    if (e.key == "]") {
        e.preventDefault();
        if (currentPage < getTotalPageCount()) {
            switchToPage(currentPage + 1);
        }
    }
    if (e.key == "[") {
        e.preventDefault();
        if (currentPage > 1) {
            switchToPage(currentPage - 1);
        }
    }
});