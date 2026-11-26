// chnumer.js

function convertChineseInterger(str, lowerCase = true, deleteHeadTen = true) {
    if (str.match(/^0+$/)) return "零";
    function trim(_str) {
        if (!_str.match(/\d+/)) {
            throw new Error("不合规的数字：数字格式不正确。");
        }
        _str = _str.replace(/^(0+(?!0))/, "");
        return _str;
    }
    str = trim(str);
    const Dl = ["零", "一", "二", "三", "四", "五", "六", "七", "八", "九"];
    const Ul = ["", "十", "百", "千"];
    const Zl = [
        "",
        "万",
        "亿",
        "兆",
        "京",
        "垓",
        "秭",
        "穰",
        "沟",
        "涧",
        "正",
        "载",
    ];
    const Dc = ["零", "壹", "贰", "叁", "肆", "伍", "陆", "柒", "捌", "玖"];
    const Uc = ["", "拾", "佰", "仟"];
    const Zc = [
        "",
        "萬",
        "億",
        "兆",
        "京",
        "垓",
        "秭",
        "穰",
        "沟",
        "涧",
        "正",
        "载",
    ];
    var D = Dl,
        U = Ul,
        Z = Zl;
    if (lowerCase == false) {
        D = Dc;
        U = Uc;
        Z = Zc;
    }
    var res = "";
    var isNegative = false;
    if (str[0] == "-") {
        isNegative = true;
        str = str.slice(1);
    }
    if (str.length % 4 != 0) {
        let targetLen = ((str.length - (str.length % 4)) / 4 + 1) * 4;
        str = str.padStart(targetLen, "0");
    }
    function forSection(_str) {
        if (_str == "0000") return "零";
        let t = _str.split("").reverse(); // [1, 0, 0, 0]
        var output = [];
        for (var i = 0; i < 4; i++) {
            let curD = D[t[i]];
            if (t[i] == "0" && i == 0) curD = "";
            let curU = "";
            if (t[i] != "0") curU = U[i];
            if (
                (output[i - 1] == "零" || output[i - 1] == "") &&
                curD == "零"
            ) {
                output.push("");
            } else {
                output.push(curD + curU);
            }
        }
        return output.reverse().join("");
    }
    // divide into chunks
    var chunks = [];
    {
        let chunkLen = 0;
        let buffer = "";
        for (var i = 0; i < str.length; i++) {
            if (chunkLen == 4) {
                chunks.push(buffer);
                buffer = "";
                chunkLen = 0;
            }
            buffer = buffer + str[i];
            chunkLen++;
            if (i == str.length - 1) {
                chunks.push(buffer);
            }
        }
    }
    chunks.reverse();
    // chunks division end
    var resArr = [];
    for (let i = 0; i < chunks.length; i++) {
        let chunkText = forSection(chunks[i]);
        if (
            i == chunks.length - 1 &&
            chunkText.startsWith(D[0] + D[1] + U[1]) &&
            deleteHeadTen
        ) {
            if (lowerCase) {
                chunkText = chunkText.replace(/^(零一十)/, "十");
            } else {
                chunkText = chunkText.replace(/^(零壹拾)/, "拾");
            }
        }
        var curZ = Z[0]; // ""
        if (chunkText != "零") {
            curZ = Z[i]; // 万
        }
        if (chunkText == "零") {
            if (resArr[i - 1][0] == "零" || resArr[i - 1] == "") {
                resArr.push("");
            } else {
                resArr.push("零");
            }
        } else if (i == chunks.length - 1 && chunkText.match(/^零/)) {
            resArr.push(chunkText.replace(/^零/, "") + curZ);
        } else {
            resArr.push(chunkText + curZ);
        }
    }
    // console.log(resArr);
    res = resArr.reverse().join(""); // raw
    res = res
        .replace(/(零{2,})/, "零")
        .replace(/^零/, "")
        .replace(/零$/, "");
    if (isNegative) {
        res = "负" + res;
    }
    return res;
}

function convertChineseDecimals(str, lowerCase = true) {
    function trim(_str) {
        if (_str.match(/[a-z][A-Z]/)) {
            throw new Error("不合规的数字：含有字母。");
        }
        _str = _str.replaceAll(/\s+/g, "");
        return _str;
    }
    str = trim(str);
    const Dl = ["零", "一", "二", "三", "四", "五", "六", "七", "八", "九"];
    const Dc = ["零", "壹", "贰", "叁", "肆", "伍", "陆", "柒", "捌", "玖"];
    var D = Dl;
    if (lowerCase == false) D = Dc;
    var res = "";
    for (var i = 0; i < str.length; i++) {
        res += D[str[i]];
    }
    return res;
}

function num2ChineseNum(str, lowerCase = true, deleteHeadTen = true) {
    // ensure its robustness
    function trim(_str) {
        if (_str.match(/[a-zA-Z]/)) {
            throw new Error("不合规的数字：数字不能含有字母。");
        }
        _str = _str.replaceAll(/\s+/g, "").replace(/^(0+(?!0))/, "0");
        if (!_str.match(/\d+(\.\d+)?/)) {
            throw new Error("不合规的数字：数字格式不正确。");
        }
        return _str;
    }
    const ORIGINAL = trim(str);
    var res = "";
    // part 1: integer part
    str = ORIGINAL.split(".")[0];
    res += convertChineseInterger(str, lowerCase, deleteHeadTen);
    if (ORIGINAL.split(".").length == 2) {
        // part 2: float part
        res += "点";
        str = ORIGINAL.split(".")[1];
        res += convertChineseDecimals(str, lowerCase, deleteHeadTen);
    }
    // console.log(res);
    return res;
}
