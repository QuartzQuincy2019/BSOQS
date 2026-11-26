// 6 search.js
// 帖子检索：标题 → 主题词 → 内容，索引只构建一次。

var searchActive = false;
var searchIndex = null;
var searchResults = [];
var searchQuery = "";
var searchSavedPage = 1;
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

function countOccurrences(text, term) {
    if (!text || !term) return 0;
    var count = 0;
    var position = 0;
    while ((position = text.indexOf(term, position)) !== -1) {
        count++;
        position += term.length;
    }
    return count;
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
            var inTitle = countOccurrences(record.title, term);
            var inTopics = countOccurrences(record.topics, term);
            var inContent = countOccurrences(record.content, term);
            if (!inTitle && !inTopics && !inContent) {
                matchedAll = false;
                break;
            }
            titleHits += inTitle;
            topicHits += inTopics;
            contentHits += inContent;
        }
        if (!matchedAll) return;

        results.push({
            blog: record.blog,
            titleHits: titleHits,
            topicHits: topicHits,
            contentHits: contentHits,
            exactTitle: countOccurrences(record.title, query),
            exactTopics: countOccurrences(record.topics, query),
            exactContent: countOccurrences(record.content, query),
        });
    });

    results.sort(function (a, b) {
        // 先看是否命中更高优先级的字段，再按该字段内的实际出现次数排序。
        if ((b.titleHits > 0) !== (a.titleHits > 0)) {
            return b.titleHits > 0 ? 1 : -1;
        }
        if (b.titleHits !== a.titleHits) return b.titleHits - a.titleHits;
        if (b.exactTitle !== a.exactTitle) return b.exactTitle - a.exactTitle;

        if ((b.topicHits > 0) !== (a.topicHits > 0)) {
            return b.topicHits > 0 ? 1 : -1;
        }
        if (b.topicHits !== a.topicHits) return b.topicHits - a.topicHits;
        if (b.exactTopics !== a.exactTopics) return b.exactTopics - a.exactTopics;

        if (b.contentHits !== a.contentHits) return b.contentHits - a.contentHits;
        if (b.exactContent !== a.exactContent) return b.exactContent - a.exactContent;

        return String(b.blog.date).localeCompare(String(a.blog.date));
    });
    return results;
}

function getSearchResultsHost() {
    return document.getElementById("PostSearchResults");
}

function enterSearchMode() {
    var host = getSearchResultsHost();
    if (host) {
        host.style.display = "";
        host.innerHTML = "";
    }
    destination.style.display = "none";
}

function leaveSearchMode() {
    var host = getSearchResultsHost();
    if (host) {
        host.innerHTML = "";
        host.style.display = "none";
    }
    destination.style.display = "";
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

function createSearchResultRow(result) {
    var row = document.createElement("div");
    row.className = "search-result";

    var title = document.createElement("a");
    title.className = "search-result-title";
    title.href = "#" + result.blog.id + "_h1";
    title.textContent = result.blog.title;
    title.addEventListener("click", function (event) {
        event.preventDefault();
        openSearchResult(result.blog.id);
    });
    row.appendChild(title);

    var meta = document.createElement("div");
    meta.className = "search-result-meta";
    meta.textContent = result.blog.date;
    if (result.blog.topics && result.blog.topics.length) {
        var topics = document.createElement("span");
        topics.className = "search-result-topics";
        topics.textContent = result.blog.topics.map(function (topic) {
            return "#" + topic;
        }).join(" ");
        meta.appendChild(document.createTextNode(" · "));
        meta.appendChild(topics);
    }
    row.appendChild(meta);

    var hits = [];
    if (result.titleHits) hits.push("标题 " + result.titleHits + " 次");
    if (result.topicHits) hits.push("主题词 " + result.topicHits + " 次");
    if (result.contentHits) hits.push("内容 " + result.contentHits + " 次");
    if (hits.length) {
        var hitInfo = document.createElement("div");
        hitInfo.className = "search-result-hit";
        hitInfo.textContent = "命中：" + hits.join(" · ");
        row.appendChild(hitInfo);
    }
    return row;
}

function openSearchResult(blogId) {
    var index = blogs.findIndex(function (blog) {
        return blog.id === blogId;
    });
    if (index < 0) return;

    var elements = getSearchElements();
    if (elements.input) elements.input.value = "";
    defaultSearchMeta();
    leaveSearchMode();
    searchActive = false;
    searchResults = [];
    searchQuery = "";
    showPageControls();

    currentPage = Math.floor(index / POSTS_IN_ONE_PAGE) + 1;
    displayStatus[blogId] = false;
    renderPage(currentPage);
    unfoldPost(blogId);
    regeneratePageButtons();
    generatePageInfo(currentPage);

    var card = document.getElementById(blogId + "_card");
    if (card) card.scrollIntoView({ behavior: "smooth", block: "start" });
}

function renderSearchPage(pageNumber) {
    var totalPages = Math.max(1, Math.ceil(searchResults.length / POSTS_IN_ONE_PAGE));
    pageNumber = Math.min(Math.max(1, pageNumber), totalPages);
    currentPage = pageNumber;

    var host = getSearchResultsHost();
    host.innerHTML = "";
    var list = document.createElement("div");
    list.className = "card search-results-card";
    searchResults
        .slice((pageNumber - 1) * POSTS_IN_ONE_PAGE, pageNumber * POSTS_IN_ONE_PAGE)
        .forEach(function (result) {
            list.appendChild(createSearchResultRow(result));
        });
    host.appendChild(list);

    showPageControls();
    regeneratePageButtons();
    generatePageInfo(pageNumber);
}

function renderSearchResults(query, results) {
    var elements = getSearchElements();
    var host = getSearchResultsHost();
    if (!searchActive) searchSavedPage = currentPage;
    searchActive = true;
    searchQuery = query;
    searchResults = results;
    enterSearchMode();

    if (!results.length) {
        var empty = document.createElement("div");
        empty.className = "search-empty";
        empty.textContent = "没有找到与“" + query + "”匹配的帖子。";
        host.appendChild(empty);
        hidePageControls();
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
    });

    renderSearchPage(1);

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
    var restorePage = searchSavedPage || currentPage || 1;
    leaveSearchMode();
    searchActive = false;
    searchResults = [];
    searchQuery = "";
    showPageControls();
    currentPage = restorePage;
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
        }, 240);
    });

    elements.input.addEventListener("keydown", function (event) {
        if (event.isComposing) return;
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
