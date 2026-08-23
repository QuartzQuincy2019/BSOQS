class CPeriod {
    name;
    startYear;
    endYear = 99999;
    constructor(_name, _startYear) {
        this.name = _name;
        this.startYear = _startYear;
    }
}

const CPN = [
    // new CPeriod("瑗玳", 202?),
    new CPeriod("秦湘", 2014),
    new CPeriod("怀柔", 1997),
    new CPeriod("青云", 1978),
    new CPeriod("留生", 1957),
    new CPeriod("康盈", 1945),
    new CPeriod("福伦", 1921),
    new CPeriod("靖海", 1899),
    new CPeriod("谷阕", 1877),
    new CPeriod("汇益", 1858),
    new CPeriod("秋酩", 1840),
    new CPeriod("翠翰", 1811),
    new CPeriod("铓渭", 1793),
    new CPeriod("尚清", 1776),
    new CPeriod("正熹", 1759),
    new CPeriod("政乾", 1722),
    new CPeriod("峥宏", 1700),
    new CPeriod("公元", 1),
];

const CPM = [
    null,
    "陬",
    "春",
    "窹",
    "余",
    "夏",
    "且",
    "相",
    "秋",
    "玄",
    "阳",
    "辜",
    "涂",
];

// 需要 tyme.min.js 和 calentime.js

const CHCP = {
    eb12: [
        null,
        "寅",
        "卯",
        "辰",
        "巳",
        "午",
        "未",
        "申",
        "酉",
        "戌",
        "亥",
        "子",
        "丑",
    ],
    m12: [
        null,
        "正",
        "二",
        "三",
        "四",
        "五",
        "六",
        "七",
        "八",
        "九",
        "十",
        "冬",
        "腊",
    ],
    getSixtyCycleYear: function (calenTime) {
        let lunarHour = SolarTime.fromYmdHms(
            ...calenTime.dataArr,
        ).getLunarHour();
        let correctYearName = lunarHour.getYearSixtyCycle().toLocaleString();
        let testYear = SolarTime.fromYmdHms(...calenTime.dataArr).year;
        let testYearName = SixtyCycleYear.fromYear(testYear)
            .toLocaleString()
            .replace(/年/, "");
        let output = 2000;
        testYearName === correctYearName
            ? (output = testYear)
            : (output = testYear - 1);
        return output;
    },
    getPeriod: function (year) {
        for (var i = 0; i < CPN.length - 1; i++) {
            CPN[i + 1].endYear = CPN[i].startYear - 1;
        }
        for (var j = 0; j < CPN.length; j++) {
            if (year <= CPN[j].endYear && year >= CPN[j].startYear) {
                return {
                    name: CPN[j].name,
                    seq: year - CPN[j].startYear + 1,
                };
            }
        }
        throw new Error("无法找到对应Period");
    },
    getYearText: function (calenTime) {
        let p = this.getPeriod(this.getSixtyCycleYear(calenTime));
        let sequence = p.seq;
        let seqText = "";
        if (sequence == 1) {
            seqText = "元";
        } else {
            seqText = num2ChineseNum(sequence, true, true);
        }
        let sc = SolarTime.fromYmdHms(...calenTime.dataArr)
            .getLunarHour()
            .getYearSixtyCycle()
            .toLocaleString();
        return p.name + seqText + "年" + sc + "年";
    },
    getHeavenMonth: function (calenTime) {
        return SolarTime.fromYmdHms(...calenTime.dataArr)
            .getLunarHour()
            .getMonthSixtyCycle()
            .toLocaleString()[0];
    },
    getEarthMonth: function (calenTime) {
        let e = SolarTime.fromYmdHms(...calenTime.dataArr)
            .getLunarHour()
            .getMonthSixtyCycle()
            .toLocaleString()
            .slice(-1);
        return CPM[this.eb12.indexOf(e)];
    },
    getLunarMonth: function (calenTime) {
        let m = SolarTime.fromYmdHms(...calenTime.dataArr)
            .getLunarHour()
            .getMonth(); // 7
        if (m < 0) {
            return "闰" + this.m12[Math.abs(m)];
        }
        return this.m12[m];
    },
    getMonthText: function (calenTime) {
        return (
            this.getHeavenMonth(calenTime) +
            this.getEarthMonth(calenTime) +
            this.getLunarMonth(calenTime) +
            "月"
        );
    },
    getDayText: function (calenTime) {
        return SolarTime.fromYmdHms(...calenTime.dataArr)
            .getLunarHour()
            .getDaySixtyCycle()
            .toLocaleString();
    },
    getFullText: function (calenTime) {
        return (
            this.getYearText(calenTime) +
            this.getMonthText(calenTime) +
            this.getDayText(calenTime)
        );
    },
};
// console.log(CHCP.getFullText(new CalenTime(2026, 8, 23, 9, 4, 0)));
console.log("chinum.js: Created CHCP function on 23rd Aug, 2026.");
