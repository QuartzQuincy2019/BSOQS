// 6 search.js
// 帖子检索：标题 → 主题词 → 内容，索引只构建一次。

var searchActive = false;
var searchIndex = null;
var searchTimer = 0;
var searchElements = null;

function normalizeSearchText(value) {
    return String(value || "")
        .toLocaleLowerCase()
        .replace(/\s+/g, " ")
        .trim();
}

function htmlToSearchText(html) {
    var holder = document.createElement("div");
    holder.innerHTML = html || "";
    return normalizeSearchText(holder.textContent);
}

function buildSearchIndex() {
    searchIndex = blogs.map(function (blog) {
        var topicText = (blog.topics || []).join(" ");
        var contentHtml = blog.html || "";
        if (!contentHtml && blog.contents) contentHtml = blog.contents.join(" ");
        return {
            blog: blog,
            title: normalizeSearchText(blog.title),
            topics: normalizeSearchText(topicText),
            content: htmlToSearchText(contentHtml),
        };
    });
}

function getSearchElements() {
    if (searchElements) return searchElements;
    searchElements = {
        area: document.getElementById("PostSearchArea"),
        input: document.getElementById("PostSearchInput"),
        button: document.getElementById("PostSearchButton"),
        clear: document.getElementById("PostSearchClear"),
        meta: document.getElementById("PostSearchMeta"),
    };
    return searchElements;
}

function defaultSearchMeta() {
    var elements = getSearchElements();
    if (elements.meta) {
        elements.meta.textContent = "按标题、主题词、内容依次检索。";
    }
}

function searchBlogs(rawQuery) {
    var query = normalizeSearchText(rawQuery);
    if (!query) return null;
    var terms = query.split(/\s+/).filter(Boolean);
    var results = [];

    searchIndex.forEach(function (record) {
        var titleHits = 0;
        var topicHits = 0;
        var contentHits = 0;
        var matchedAll = true;

        for (var i = 0; i < terms.length; i++) {
            var term = terms[i];
            var inTitle = record.title.indexOf(term) !== -1;
            var inTopics = record.topics.indexOf(term) !== -1;
            var inContent = record.content.indexOf(term) !== -1;
            if (!inTitle && !inTopics && !inContent) {
                matchedAll = false;
                break;
            }
            if (inTitle) titleHits++;
            if (inTopics) topicHits++;
            if (inContent) contentHits++;
        }
        if (!matchedAll) return;

        var exactTitle = record.title.indexOf(query) !== -1;
        var exactTopics = record.topics.indexOf(query) !== -1;
        var exactContent = record.content.indexOf(query) !== -1;
        var score =
            titleHits * 10000 +
            topicHits * 1000 +
            contentHits * 20 +
            (exactTitle ? 5000 : 0) +
            (exactTopics ? 500 : 0) +
            (exactContent ? 5 : 0);

        results.push({
            blog: record.blog,
            titleHits: titleHits,
            topicHits: topicHits,
            contentHits: contentHits,
            score: score,
        });
    });

    results.sort(function (a, b) {
        if (b.score !== a.score) return b.score - a.score;
        return String(b.blog.date).localeCompare(String(a.blog.date));
    });
    return results;
}

function hidePageControls() {
    var pageButtons = document.getElementById("pageButtonArea");
    var pageInfo = document.getElementById("PageInfo");
    if (pageButtons) pageButtons.style.display = "none";
    if (pageInfo) pageInfo.style.display = "none";
}

function showPageControls() {
    var pageButtons = document.getElementById("pageButtonArea");
    var pageInfo = document.getElementById("PageInfo");
    if (pageButtons) pageButtons.style.display = "";
    if (pageInfo) pageInfo.style.display = "";
}

function renderSearchResults(query, results) {
    var elements = getSearchElements();
    destination.innerHTML = "";
    hidePageControls();
    searchActive = true;

    if (!results.length) {
        var empty = document.createElement("div");
        empty.className = "search-empty";
        empty.textContent = "没有找到与“" + query + "”匹配的帖子。";
        destination.appendChild(empty);
        if (elements.meta) {
            elements.meta.textContent = "“" + query + "” 没有匹配结果。";
        }
        return;
    }

    var titleCount = 0;
    var topicCount = 0;
    var contentCount = 0;
    results.forEach(function (result) {
        if (result.titleHits) titleCount++;
        if (result.topicHits) topicCount++;
        if (result.contentHits) contentCount++;
        displayStatus[result.blog.id] = false;
        generateFoldedPost(result.blog);
    });

    if (elements.meta) {
        elements.meta.textContent =
            "“" + query + "” 匹配 " + results.length + " 篇 · 标题 " +
            titleCount + " · 主题词 " + topicCount + " · 内容 " + contentCount;
    }
}

function runSearch(rawQuery) {
    var elements = getSearchElements();
    var query = normalizeSearchText(rawQuery);
    if (!query) {
        clearSearch();
        return;
    }
    if (!searchIndex) buildSearchIndex();
    renderSearchResults(query, searchBlogs(query));
}

function clearSearch() {
    var elements = getSearchElements();
    if (elements.input) elements.input.value = "";
    defaultSearchMeta();
    if (!searchActive) return;
    searchActive = false;
    showPageControls();
    renderPage(currentPage);
    regeneratePageButtons();
    generatePageInfo(currentPage);
}

function initSearch() {
    var elements = getSearchElements();
    if (!elements.area || !elements.input) return;
    buildSearchIndex();
    defaultSearchMeta();

    elements.input.addEventListener("input", function () {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(function () {
            runSearch(elements.input.value);
        }, 140);
    });

    elements.input.addEventListener("keydown", function (event) {
        if (event.key === "Enter") {
            event.preventDefault();
            clearTimeout(searchTimer);
            runSearch(elements.input.value);
        } else if (event.key === "Escape") {
            event.preventDefault();
            clearSearch();
        }
    });

    if (elements.button) {
        elements.button.addEventListener("click", function () {
            clearTimeout(searchTimer);
            runSearch(elements.input.value);
        });
    }
    if (elements.clear) {
        elements.clear.addEventListener("click", clearSearch);
    }
}

initSearch();
