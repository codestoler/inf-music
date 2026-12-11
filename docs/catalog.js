// Music definitions used in the accompanying chord workbook.
(() => {
  "use strict";
  const keys = ["C","D♭","D","E♭","E","F","G♭","G","A♭","A","B♭","B","C♯","D♯","F♯","G♯","A♯","C♭","F♭","E♯","B♯"];
  const types = [
    {"id":0,"group":"三和弦","suffix":"","name":"大三","formula":"1 3 5","tones":[[1,0],[3,4],[5,7]]},
    {"id":1,"group":"三和弦","suffix":"m","name":"小三","formula":"1 ♭3 5","tones":[[1,0],[3,3],[5,7]]},
    {"id":2,"group":"三和弦","suffix":"dim","name":"减三","formula":"1 ♭3 ♭5","tones":[[1,0],[3,3],[5,6]]},
    {"id":3,"group":"三和弦","suffix":"aug","name":"增三","formula":"1 3 ♯5","tones":[[1,0],[3,4],[5,8]]},
    {"id":4,"group":"七和弦","suffix":"7","name":"属七","formula":"1 3 5 ♭7","tones":[[1,0],[3,4],[5,7],[7,10]]},
    {"id":5,"group":"七和弦","suffix":"maj7","name":"大七","formula":"1 3 5 7","tones":[[1,0],[3,4],[5,7],[7,11]]},
    {"id":6,"group":"七和弦","suffix":"m7","name":"小七","formula":"1 ♭3 5 ♭7","tones":[[1,0],[3,3],[5,7],[7,10]]},
    {"id":7,"group":"七和弦","suffix":"m(maj7)","name":"小大七","formula":"1 ♭3 5 7","tones":[[1,0],[3,3],[5,7],[7,11]]},
    {"id":8,"group":"七和弦","suffix":"m7♭5","name":"半减七","formula":"1 ♭3 ♭5 ♭7","tones":[[1,0],[3,3],[5,6],[7,10]]},
    {"id":9,"group":"七和弦","suffix":"dim7","name":"减七","formula":"1 ♭3 ♭5 ♭♭7","tones":[[1,0],[3,3],[5,6],[7,9]]},
    {"id":10,"group":"七和弦","suffix":"aug(maj7)","name":"增大七","formula":"1 3 ♯5 7","tones":[[1,0],[3,4],[5,8],[7,11]]},
    {"id":11,"group":"七和弦","suffix":"7♯5","name":"增五属七","formula":"1 3 ♯5 ♭7","tones":[[1,0],[3,4],[5,8],[7,10]]},
    {"id":12,"group":"挂留","suffix":"sus2","name":"挂二","formula":"1 2 5","tones":[[1,0],[2,2],[5,7]]},
    {"id":13,"group":"挂留","suffix":"sus4","name":"挂四","formula":"1 4 5","tones":[[1,0],[4,5],[5,7]]},
    {"id":14,"group":"挂留","suffix":"7sus2","name":"属七挂二","formula":"1 2 5 ♭7","tones":[[1,0],[2,2],[5,7],[7,10]]},
    {"id":15,"group":"挂留","suffix":"7sus4","name":"属七挂四","formula":"1 4 5 ♭7","tones":[[1,0],[4,5],[5,7],[7,10]]},
    {"id":16,"group":"挂留","suffix":"maj7sus2","name":"大七挂二","formula":"1 2 5 7","tones":[[1,0],[2,2],[5,7],[7,11]]},
    {"id":17,"group":"挂留","suffix":"maj7sus4","name":"大七挂四","formula":"1 4 5 7","tones":[[1,0],[4,5],[5,7],[7,11]]},
    {"id":18,"group":"挂留","suffix":"9sus4","name":"属九挂四","formula":"1 4 5 ♭7 9","tones":[[1,0],[4,5],[5,7],[7,10],[9,14]]},
    {"id":19,"group":"挂留","suffix":"13sus4","name":"属十三挂四（含九音）","formula":"1 4 5 ♭7 9 13","tones":[[1,0],[4,5],[5,7],[7,10],[9,14],[13,21]]},
    {"id":20,"group":"附加音","suffix":"5","name":"强力和弦","formula":"1 5","tones":[[1,0],[5,7]]},
    {"id":21,"group":"附加音","suffix":"6","name":"大六","formula":"1 3 5 6","tones":[[1,0],[3,4],[5,7],[6,9]]},
    {"id":22,"group":"附加音","suffix":"m6","name":"小六","formula":"1 ♭3 5 6","tones":[[1,0],[3,3],[5,7],[6,9]]},
    {"id":23,"group":"附加音","suffix":"6/9","name":"大六九","formula":"1 3 5 6 9","tones":[[1,0],[3,4],[5,7],[6,9],[9,14]]},
    {"id":24,"group":"附加音","suffix":"m6/9","name":"小六九","formula":"1 ♭3 5 6 9","tones":[[1,0],[3,3],[5,7],[6,9],[9,14]]},
    {"id":25,"group":"附加音","suffix":"add9","name":"大三加九","formula":"1 3 5 9","tones":[[1,0],[3,4],[5,7],[9,14]]},
    {"id":26,"group":"附加音","suffix":"m(add9)","name":"小三加九","formula":"1 ♭3 5 9","tones":[[1,0],[3,3],[5,7],[9,14]]},
    {"id":27,"group":"附加音","suffix":"add11","name":"大三加十一","formula":"1 3 5 11","tones":[[1,0],[3,4],[5,7],[11,17]]},
    {"id":28,"group":"扩展","suffix":"9","name":"属九","formula":"1 3 5 ♭7 9","tones":[[1,0],[3,4],[5,7],[7,10],[9,14]]},
    {"id":29,"group":"扩展","suffix":"maj9","name":"大九","formula":"1 3 5 7 9","tones":[[1,0],[3,4],[5,7],[7,11],[9,14]]},
    {"id":30,"group":"扩展","suffix":"m9","name":"小九","formula":"1 ♭3 5 ♭7 9","tones":[[1,0],[3,3],[5,7],[7,10],[9,14]]},
    {"id":31,"group":"扩展","suffix":"11","name":"属十一","formula":"1 3 5 ♭7 9 11","tones":[[1,0],[3,4],[5,7],[7,10],[9,14],[11,17]]},
    {"id":32,"group":"扩展","suffix":"maj11","name":"大十一","formula":"1 3 5 7 9 11","tones":[[1,0],[3,4],[5,7],[7,11],[9,14],[11,17]]},
    {"id":33,"group":"扩展","suffix":"m11","name":"小十一","formula":"1 ♭3 5 ♭7 9 11","tones":[[1,0],[3,3],[5,7],[7,10],[9,14],[11,17]]},
    {"id":34,"group":"扩展","suffix":"13","name":"属十三","formula":"1 3 5 ♭7 9 11 13","tones":[[1,0],[3,4],[5,7],[7,10],[9,14],[11,17],[13,21]]},
    {"id":35,"group":"扩展","suffix":"maj13","name":"大十三","formula":"1 3 5 7 9 11 13","tones":[[1,0],[3,4],[5,7],[7,11],[9,14],[11,17],[13,21]]},
    {"id":36,"group":"扩展","suffix":"m13","name":"小十三","formula":"1 ♭3 5 ♭7 9 11 13","tones":[[1,0],[3,3],[5,7],[7,10],[9,14],[11,17],[13,21]]},
    {"id":37,"group":"变化属和弦","suffix":"7♭5","name":"降五属七","formula":"1 3 ♭5 ♭7","tones":[[1,0],[3,4],[5,6],[7,10]]},
    {"id":38,"group":"变化属和弦","suffix":"7♭9","name":"降九属七","formula":"1 3 5 ♭7 ♭9","tones":[[1,0],[3,4],[5,7],[7,10],[9,13]]},
    {"id":39,"group":"变化属和弦","suffix":"7♯9","name":"升九属七","formula":"1 3 5 ♭7 ♯9","tones":[[1,0],[3,4],[5,7],[7,10],[9,15]]},
    {"id":40,"group":"变化属和弦","suffix":"7♯11","name":"升十一属七","formula":"1 3 5 ♭7 ♯11","tones":[[1,0],[3,4],[5,7],[7,10],[11,18]]},
    {"id":41,"group":"变化属和弦","suffix":"7♭13","name":"降十三属七","formula":"1 3 5 ♭7 ♭13","tones":[[1,0],[3,4],[5,7],[7,10],[13,20]]},
    {"id":42,"group":"变化属和弦","suffix":"7(♭9,♯5)","name":"降九升五属七","formula":"1 3 ♯5 ♭7 ♭9","tones":[[1,0],[3,4],[5,8],[7,10],[9,13]]}
  ];
  const modes = [
    {"id":0,"family":"自然大调","name":"自然大调 Ionian","steps":[0,2,4,5,7,9,11]},
    {"id":1,"family":"自然大调","name":"多利亚 Dorian","steps":[0,2,3,5,7,9,10]},
    {"id":2,"family":"自然大调","name":"弗里几亚 Phrygian","steps":[0,1,3,5,7,8,10]},
    {"id":3,"family":"自然大调","name":"利底亚 Lydian","steps":[0,2,4,6,7,9,11]},
    {"id":4,"family":"自然大调","name":"混合利底亚 Mixolydian","steps":[0,2,4,5,7,9,10]},
    {"id":5,"family":"自然大调","name":"自然小调 Aeolian","steps":[0,2,3,5,7,8,10]},
    {"id":6,"family":"自然大调","name":"洛克里亚 Locrian","steps":[0,1,3,5,6,8,10]},
    {"id":7,"family":"和声小调","name":"和声小调","steps":[0,2,3,5,7,8,11]},
    {"id":8,"family":"和声小调","name":"Locrian ♮6","steps":[0,1,3,5,6,9,10]},
    {"id":9,"family":"和声小调","name":"Ionian ♯5","steps":[0,2,4,5,8,9,11]},
    {"id":10,"family":"和声小调","name":"Dorian ♯4","steps":[0,2,3,6,7,9,10]},
    {"id":11,"family":"和声小调","name":"Phrygian dominant","steps":[0,1,4,5,7,8,10]},
    {"id":12,"family":"和声小调","name":"Lydian ♯2","steps":[0,3,4,6,7,9,11]},
    {"id":13,"family":"和声小调","name":"Ultralocrian","steps":[0,1,3,4,6,8,9]},
    {"id":14,"family":"旋律小调","name":"旋律小调（上行型）","steps":[0,2,3,5,7,9,11]},
    {"id":15,"family":"旋律小调","name":"Dorian ♭2","steps":[0,1,3,5,7,9,10]},
    {"id":16,"family":"旋律小调","name":"Lydian augmented","steps":[0,2,4,6,8,9,11]},
    {"id":17,"family":"旋律小调","name":"Lydian dominant","steps":[0,2,4,6,7,9,10]},
    {"id":18,"family":"旋律小调","name":"Mixolydian ♭6","steps":[0,2,4,5,7,8,10]},
    {"id":19,"family":"旋律小调","name":"Locrian ♮2","steps":[0,2,3,5,6,8,10]},
    {"id":20,"family":"旋律小调","name":"Altered（变化调式）","steps":[0,1,3,4,6,8,10]},
    {"id":21,"family":"和声大调","name":"和声大调","steps":[0,2,4,5,7,8,11]},
    {"id":22,"family":"和声大调","name":"Dorian ♭5","steps":[0,2,3,5,6,9,10]},
    {"id":23,"family":"和声大调","name":"Phrygian ♭4","steps":[0,1,3,4,7,8,10]},
    {"id":24,"family":"和声大调","name":"Lydian ♭3","steps":[0,2,3,6,7,9,11]},
    {"id":25,"family":"和声大调","name":"Mixolydian ♭2","steps":[0,1,4,5,7,9,10]},
    {"id":26,"family":"和声大调","name":"Lydian augmented ♯2","steps":[0,3,4,6,8,9,11]},
    {"id":27,"family":"和声大调","name":"Locrian ♭♭7","steps":[0,1,3,5,6,8,9]}
  ];
  const labels = {
  "0 4 7": [
    "大三"
  ],
  "0 3 7": [
    "小三"
  ],
  "0 3 6": [
    "减三"
  ],
  "0 4 8": [
    "增三"
  ],
  "0 4 7 10": [
    "属七"
  ],
  "0 4 7 11": [
    "大七"
  ],
  "0 3 7 10": [
    "小七"
  ],
  "0 3 7 11": [
    "小大七"
  ],
  "0 3 6 10": [
    "半减七"
  ],
  "0 3 6 9": [
    "减七"
  ],
  "0 4 8 11": [
    "增大七"
  ],
  "0 4 8 10": [
    "增五属七"
  ],
  "0 2 7": [
    "挂二"
  ],
  "0 5 7": [
    "挂四"
  ],
  "0 2 7 10": [
    "属七挂二"
  ],
  "0 5 7 10": [
    "属七挂四"
  ],
  "0 2 7 11": [
    "大七挂二"
  ],
  "0 5 7 11": [
    "大七挂四"
  ],
  "0 2 5 7 10": [
    "属九挂四",
    "商调式"
  ],
  "0 2 5 7 9 10": [
    "属十三挂四（含九音）"
  ],
  "0 7": [
    "强力和弦"
  ],
  "0 4 7 9": [
    "大六"
  ],
  "0 3 7 9": [
    "小六"
  ],
  "0 2 4 7 9": [
    "大六九",
    "宫调式"
  ],
  "0 2 3 7 9": [
    "小六九"
  ],
  "0 2 4 7": [
    "大三加九"
  ],
  "0 2 3 7": [
    "小三加九"
  ],
  "0 4 5 7": [
    "大三加十一"
  ],
  "0 2 4 7 10": [
    "属九"
  ],
  "0 2 4 7 11": [
    "大九"
  ],
  "0 2 3 7 10": [
    "小九"
  ],
  "0 2 4 5 7 10": [
    "属十一"
  ],
  "0 2 4 5 7 11": [
    "大十一"
  ],
  "0 2 3 5 7 10": [
    "小十一"
  ],
  "0 2 4 5 7 9 10": [
    "属十三",
    "混合利底亚 Mixolydian"
  ],
  "0 2 4 5 7 9 11": [
    "大十三",
    "自然大调 Ionian"
  ],
  "0 2 3 5 7 9 10": [
    "小十三",
    "多利亚 Dorian"
  ],
  "0 4 6 10": [
    "降五属七"
  ],
  "0 1 4 7 10": [
    "降九属七"
  ],
  "0 3 4 7 10": [
    "升九属七"
  ],
  "0 4 6 7 10": [
    "升十一属七"
  ],
  "0 4 7 8 10": [
    "降十三属七"
  ],
  "0 1 4 8 10": [
    "降九升五属七"
  ],
  "0 1 3 5 7 8 10": [
    "弗里几亚 Phrygian"
  ],
  "0 2 4 6 7 9 11": [
    "利底亚 Lydian"
  ],
  "0 2 3 5 7 8 10": [
    "自然小调 Aeolian"
  ],
  "0 1 3 5 6 8 10": [
    "洛克里亚 Locrian"
  ],
  "0 2 3 5 7 8 11": [
    "和声小调"
  ],
  "0 1 3 5 6 9 10": [
    "Locrian ♮6"
  ],
  "0 2 4 5 8 9 11": [
    "Ionian ♯5"
  ],
  "0 2 3 6 7 9 10": [
    "Dorian ♯4"
  ],
  "0 1 4 5 7 8 10": [
    "Phrygian dominant"
  ],
  "0 3 4 6 7 9 11": [
    "Lydian ♯2"
  ],
  "0 1 3 4 6 8 9": [
    "Ultralocrian"
  ],
  "0 2 3 5 7 9 11": [
    "旋律小调（上行型）"
  ],
  "0 1 3 5 7 9 10": [
    "Dorian ♭2"
  ],
  "0 2 4 6 8 9 11": [
    "Lydian augmented"
  ],
  "0 2 4 6 7 9 10": [
    "Lydian dominant"
  ],
  "0 2 4 5 7 8 10": [
    "Mixolydian ♭6"
  ],
  "0 2 3 5 6 8 10": [
    "Locrian ♮2"
  ],
  "0 1 3 4 6 8 10": [
    "Altered（变化调式）"
  ],
  "0 2 4 5 7 8 11": [
    "和声大调"
  ],
  "0 2 3 5 6 9 10": [
    "Dorian ♭5"
  ],
  "0 1 3 4 7 8 10": [
    "Phrygian ♭4"
  ],
  "0 2 3 6 7 9 11": [
    "Lydian ♭3"
  ],
  "0 1 4 5 7 9 10": [
    "Mixolydian ♭2"
  ],
  "0 3 4 6 8 9 11": [
    "Lydian augmented ♯2"
  ],
  "0 1 3 5 6 8 9": [
    "Locrian ♭♭7"
  ],
  "0 3 5 8 10": [
    "角调式"
  ],
  "0 2 5 7 9": [
    "徵调式"
  ],
  "0 3 5 7 10": [
    "羽调式"
  ],
  "0 2 4 6 8 10": [
    "全音音阶"
  ],
  "0 1 3 4 6 7 9 10": [
    "半全减音阶"
  ],
  "0 2 3 5 6 8 9 11": [
    "全半减音阶"
  ],
  "0 3 5 6 7 10": [
    "小调布鲁斯音阶"
  ],
  "0 1 2 3 4 5 6 7 8 9 10 11": [
    "半音音阶"
  ]
};

  const letters = "CDEFGAB";
  const natural = [0, 2, 4, 5, 7, 9, 11];
  const groups = [...new Set(types.map(type => type.group))];
  const chromatic = keys.slice(0, 12);
  const mod = n => ((n % 12) + 12) % 12;
  const accidentals = n => (n < 0 ? "♭" : "♯").repeat(Math.abs(n));
  const pitch = name => mod(natural[letters.indexOf(name[0])] +
    [...name.slice(1)].reduce((a, sign) => a + (sign === "♯" ? 1 : -1), 0));

  function spell(root, degree, semitones) {
    const letter = (letters.indexOf(root[0]) + degree - 1) % 7;
    return letters[letter] + accidentals(mod(pitch(root) + semitones - natural[letter] + 6) - 6);
  }

  function transposition(from,to) {
    const semitones=mod(pitch(to)-pitch(from)+5)-5;
    const degree=(letters.indexOf(to[0])-letters.indexOf(from[0])+7)%7+1;
    return {semitones,name:note=>spell(note,degree,semitones)};
  }

  function intervalFormula(degree, semitones) {
    const expected = natural[(degree - 1) % 7] + Math.floor((degree - 1) / 7) * 12;
    return accidentals(semitones - expected) + degree;
  }

  function scaleFrom(root, steps, degrees) {
    const base = 48 + pitch(root);
    const scale = steps.map((step, i) => ({
      midi: base + step,
      name: spell(root, degrees ? degrees[i] : i + 1, step)
    }));
    return [...scale, {midi: base + 12, name: root}];
  }

  const wholeTone = {name:"全音音阶",steps:[0,2,4,6,8,10],degrees:[1,2,3,4,5,7]};
  const halfWhole = {name:"半全减音阶",steps:[0,1,3,4,6,7,9,10],degrees:[1,2,2,3,4,5,6,7]};
  const wholeHalf = {name:"全半减音阶",steps:[0,2,3,5,6,8,9,11],degrees:[1,2,3,4,5,6,7,7]};
  function suggestedScale(type) {
    const suffix = type.suffix;
    if (suffix === "dim7") return wholeHalf;
    if (["7♯9","7♭9"].includes(suffix)) return halfWhole;
    if (["aug","7♯5","7♭5"].includes(suffix)) return wholeTone;
    if (suffix === "aug(maj7)") return modes[9];
    if (suffix === "m(maj7)") return modes[14];
    if (suffix === "7(♭9,♯5)") return modes[20];
    if (suffix === "7♭13") return modes[18];
    if (suffix === "7♯11") return modes[17];
    if (["dim","m7♭5"].includes(suffix)) return modes[6];
    if (type.tones.some(([d,s]) => d === 7 && s === 10) &&
        !type.tones.some(([d,s]) => d === 3 && s === 3)) return modes[4];
    if (suffix.startsWith("m") && !suffix.startsWith("maj")) return modes[1];
    return modes[0];
  }

  const sets = [];
  for (let mask = 0; mask < 2048; mask++) {
    const intervals = [0];
    for (let i = 1; i < 12; i++) {
      if (mask & (1 << (i - 1))) intervals.push(i);
    }
    const known = labels[intervals.join(" ")] || [];
    sets.push({size:intervals.length, intervals, name:known.join(" / ")});
  }
  sets.sort((a,b) => a.size - b.size);
  sets.forEach((set,id) => set.id = id);

  const byStructure = new Map(types.slice(0,12).map(type => [
    type.tones.map(([, semitones]) => semitones).join(","), type
  ]));

  function degreeChord(key, mode, degree, size) {
    const scale = scaleFrom(key, mode.steps);
    const index = degree - 1;
    const root = scale[index].name;
    const names = [];
    const offsets = [];
    for (let i = 0; i < size; i++) {
      const pos = (index + i * 2) % 7;
      names.push(scale[pos].name);
      offsets.push(mod(mode.steps[pos] - mode.steps[index]));
    }
    const formula = offsets.map((s,i) => intervalFormula(i*2+1,s)).join(" ");
    const type = byStructure.get(offsets.join(","));
    const symbol = root + (type ? type.suffix : "(" + formula.split(" ").slice(1).join(",") + ")");
    return {root,names,offsets,symbol,formula,quality:type?.name || (size===3?"三和弦":"七和弦"),
      scale,scaleName:key+" "+mode.name,
      description:key+" "+mode.name+"的第 "+degree+" 级，配套音阶从调式主音起奏。"};
  }

  function standalone(key, type, dominant) {
    const root = dominant ? spell(key,5,7) : key;
    const suggested = suggestedScale(type);
    const names = type.tones.map(([d,s]) => spell(root,d,s));
    const third = spell(root,3,4);
    let description = "配套音阶以 "+root+" 为中心，包含这个和弦的所有音级。";
    if (dominant) {
      let resolution = "导音 "+third+" 可上行至 "+key+"。";
      if (type.suffix.includes("sus4")) resolution = "挂四音 "+spell(root,4,5)+" 可下行至 "+third+"。";
      if (type.suffix.includes("sus2")) resolution = "挂二音 "+spell(root,2,2)+" 可上行至 "+third+"。";
      description = key+" 的属音是 "+root+"。"+resolution;
    }
    return {root,names, offsets:type.tones.map(([,s]) => s),symbol:root+type.suffix,
      quality:type.name,formula:type.formula,scale:scaleFrom(root,suggested.steps,suggested.degrees),
      scaleName:root+" "+suggested.name,
      description};
  }

  function pitchSet(key,set) {
    const names = set.intervals.map(n => n === 0 ? key : chromatic[mod(pitch(key)+n)]);
    const base = 48 + pitch(key);
    const scale = set.intervals.map((n,i) => ({midi:base+n,name:names[i]}));
    scale.push({midi:base+12,name:key});
    // An arbitrary set may have several harmonic readings. Preserve the center
    // and spell the remaining pitches as in the workbook's chromatic index.
    return {root:key,names,offsets:set.intervals,symbol:key+" {"+set.intervals.join(" ")+"}",
      quality:set.name || set.size+" 音集合",formula:set.intervals.join(" ")+"（半音）",
      scale,scaleName:key+" 集合音列",description:"按所选集合的半音距上行至八度，供比较同一组音的纵向与横向听感。"};
  }

  function resolve({kind="chord",key="C",type,mode=0,degree=1,size=3,set=0,inversion=0}={}) {
    let chord;
    if (kind === "mode") chord = degreeChord(key,modes[mode],Number(degree),Number(size));
    else if (kind === "set") chord = pitchSet(key,sets[set]);
    else chord = standalone(key,types[type ?? (kind === "dominant" ? 4 : 0)],kind === "dominant");
    const i = Math.min(Math.max(0,Number(inversion)||0),chord.names.length-1);
    const bass = chord.names[i];
    const inversions = chord.names.map((n,pos) => pos ? chord.symbol+"/"+n : chord.symbol);
    const base = 48 + pitch(i ? bass : chord.root);
    const notes = chord.names.map((name,pos) => ({
      midi: base + (i ? mod(pitch(name)-pitch(bass)) : chord.offsets[pos]), name
    })).sort((a,b) => a.midi-b.midi);
    return {...chord, bass,inversions,notes, symbol:inversions[i]};
  }

  function identify(midis,key='C'){
    const played=[...new Set(midis)].sort((a,b)=>a-b);
    if(played.length<3||played.length>6)return [];
    const bass=mod(played[0]), mask=played.reduce((bits,n)=>bits|(1<<mod(n)),0);
    const scale=scaleFrom(key,modes[0].steps);
    const matches=[];
    for(let pc=0;pc<12;pc++){
      if(!(mask&(1<<pc)))continue;
      const root=scale.find(n=>mod(n.midi)===pc)?.name??chromatic[pc];
      for(const type of types){
        const pcs=type.tones.map(([,offset])=>mod(pc+offset));
        const full=pcs.reduce((bits,p)=>bits|(1<<p),0);
        if((mask&full)!==mask)continue;
        const missing=type.tones.filter((_,i)=>!(mask&(1<<pcs[i])));
        if(missing.length){
          // Only omit conventional inner tones. The root, quality, seventh
          // and named extension must still be present in the played notes.
          const highest=type.tones.at(-1)[0];
          if(type.tones.length<4||missing.some(([d,s])=>
            !(d===5&&s===7||d===9&&s===14&&highest>=11||d===11&&s===17&&highest===13)))continue;
        }
        const inversion=pcs.indexOf(bass);
        const chord=resolve({key:root,type:type.id,inversion});
        if(missing.length){
          const degrees={5:'五音',9:'九音',11:'十一音'};
          chord.quality+='（省略'+missing.map(([d])=>degrees[d]).join('、')+'）';
          chord.names=chord.names.filter((_,i)=>mask&(1<<pcs[i]));
        }
        matches.push({chord,missing:missing.length,rootPosition:pc===bass,tonic:pc===pitch(key),order:type.id});
      }
    }
    return matches.sort((a,b)=>a.missing-b.missing||Number(b.rootPosition)-Number(a.rootPosition)||
      Number(b.tonic)-Number(a.tonic)||a.order-b.order).map(m=>m.chord);
  }
  window.ChordCatalog = {keys,types,modes,groups,sets,resolve,identify,transposition};
})();
