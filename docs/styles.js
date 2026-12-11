(() => {
  'use strict';
  const profiles = [];
  function add(id, name, key, bpm, models, patterns, lead, drums, band, meter = 4) {
    profiles.push({id, name, key, bpm, models:models.split(' '), patterns:patterns.split(' '),
      lead, drums, band, meter});
  }

  // The first progression is the home cadence. Related progressions are available
  // for answers and development, while the meter stays fixed throughout a piece.
  add('cool','冷爵士','F',84,'jazz dorian doowop','shell charleston swing','swing','jazz','cool');
  add('swing','摇摆爵士','B♭',136,'jazz doowop blues','swing charleston shell','swing','swing','swing');
  add('bebop','比博普','E♭',168,'jazz blues dorian','charleston shell swing','bebop','jazz','bop');
  add('bossa','波萨诺瓦','F',118,'jazz dorian doowop','bossa syncBossa shell','bossa','bossa','bossa');
  add('blues','十二小节布鲁斯','A',102,'blues blues mixolydian','shuffle swing backbeat','blues','blues','blues');
  add('slowblues','慢蓝调','E',66,'blues jazz doowop','triplet shuffle shell','blues','blues','blues');
  add('soul','灵魂乐','F',91,'doowop jazz blues','ballad backbeat shell','soul','soul','soul');
  add('neosoul','新灵魂乐','D',82,'dorian jazz doowop','pocket shell funk','soul','soul','rhodes');
  add('rnb','节奏布鲁斯','A♭',78,'doowop dorian jazz','pocket ballad funk','soul','hiphop','rhodes');
  add('funk','放克','E',108,'dorian mixolydian blues','funk pocket skank','funk','funk','funk');
  add('boombap','Boom bap','D',88,'dorian lament jazz','pocket backbeat shell','funk','hiphop','beats');
  add('memphis','孟菲斯说唱','F',140,'memphisLoop lament','memphisStab memphisEcho shell','memphisBell','memphis','memphis');
  add('lofi','Lo-fi Hip-hop','F',74,'jazz dorian doowop','shell pocket ballad','ambient','hiphop','lofi');
  add('reggae','雷鬼','G',80,'mixolydian axis dorian','skank doubleSkank','reggae','reggae','reggae');
  add('rock','经典摇滚','A',120,'mixolydian blues axis','backbeat drive folk','blues','rock','rock');
  add('indie','独立摇滚','D',114,'axis mixolydian lament','drive arp backbeat','pop','rock','indie');
  add('pop','流行抒情','C',82,'axis doowop classical','ballad arp block','pop','soul','pop');
  add('jaychou','周杰伦 · 华语流行','G',86,'popDescent axis lament','pianoHook arp pocket','mandopop','hiphop','mandopop');
  add('davidtao','陶喆 · 华语 R&B','E♭',94,'soulTurn jazz doowop','guitarPocket pocket shell','soulAnswer','soul','mandosoul');
  add('ballade','Ballade · 浪漫叙事曲','G',76,'minorNarrative classical lament','narrativeArp waltzArp cloud','narrative','chamber','ballade',3);
  add('ballad','Ballad · 流行慢歌','C',66,'plagalSong doowop axis','slowBallad ballad arp','longline','rock','ballad');
  add('folk','原声民谣','G',96,'axis doowop mixolydian','folk arp ballad','folk','chamber','folk');
  add('country','乡村','D',110,'doowop mixolydian axis','boomchick folk drive','folk','country','country');
  add('chamber','古典室内乐','G',92,'classical classical doowop','alberti arp block','baroque','chamber','chamber');
  add('bach','巴赫圣咏','C',76,'classical','block chorale','baroque','chamber','chorale');
  add('nocturne','夜曲','A',64,'lament classical jazz','arp ballad triplet','nocturne','chamber','nocturne');
  add('waltz','圆舞曲','D',132,'classical doowop axis','waltz waltzArp waltzLift','waltz','chamber','waltz',3);
  add('minimal','极简主义','C',102,'dorian axis classical','arp alberti drive','minimal','chamber','minimal');
  add('dream','梦幻','D',78,'dreamPedal plagalSong','dreamSway dreamRipple cloud','dreamLine','dream','dream',3);
  add('ambient','氛围','D',56,'dorian lament axis','block cloud ballad','ambient','chamber','ambient');
  add('film','电影配乐','D',80,'lament classical dorian','cloud arp triplet','nocturne','chamber','film');

  const byId = new Map(profiles.map(p=>[p.id,p]));
  window.StudioStyles = {profiles, byId, tracks:(profile,expanded)=>EnsembleOrchestration.tracks(profile,expanded)};
})();
