var rule = {
    title: '儿童探索',
    host: 'https://archive.org',
    homeUrl: '',
    url: '/advancedsearch.php?q=fyclass+AND+mediatype%3Amovies&fl[]=identifier&fl[]=title&fl[]=description&rows=24&page=fypage&sort[]=downloads+desc&output=json',
    searchUrl: '/advancedsearch.php?q=title%3A%28**%29+AND+mediatype%3Amovies&fl[]=identifier&fl[]=title&rows=24&page=fypage&output=json',
    searchable: 2, quickSearch: 0, filterable: 0, timeout: 15000,
    class_name: '经典动画&自然动物&太空宇宙&音乐&科学&故事',
    class_url: 'collection%3Aanimationandcartoons&collection%3Anature&space&music&science+AND+collection%3Aopensource_movies&story+AND+collection%3Aanimationandcartoons',
    headers: {'User-Agent': 'Mozilla/5.0'},
    play_parse: true,
    lazy: 'js:input={parse:0,url:input};',
    limit: 24,
    推荐: 'js:var r=JSON.parse(request(input));var v=[];r.response.docs.forEach(function(d){v.push({vod_id:d.identifier,vod_name:d.title||d.identifier,vod_pic:"https://archive.org/services/img/"+d.identifier,vod_remarks:""})});VODS=v;',
    一级: 'js:var r=JSON.parse(request(input));var v=[];r.response.docs.forEach(function(d){v.push({vod_id:d.identifier,vod_name:d.title||d.identifier,vod_pic:"https://archive.org/services/img/"+d.identifier,vod_remarks:""})});VODS=v;',
    二级: 'js:var id=input;var r=JSON.parse(request("https://archive.org/metadata/"+id));var eps=[];(r.files||[]).forEach(function(f){if(/\\.(mp4|m4v|webm)$/i.test(f.name))eps.push(f.name.replace(/\\.[^.]+$/,"")+"$https://archive.org/download/"+id+"/"+encodeURIComponent(f.name))});VOD={vod_id:id,vod_name:(r.metadata&&r.metadata.title)||id,vod_pic:"https://archive.org/services/img/"+id,vod_content:(r.metadata&&r.metadata.description)||"",vod_play_from:"在线播放",vod_play_url:eps.join("#")};',
    搜索: 'js:var r=JSON.parse(request(input));var v=[];r.response.docs.forEach(function(d){v.push({vod_id:d.identifier,vod_name:d.title||d.identifier,vod_pic:"https://archive.org/services/img/"+d.identifier,vod_remarks:""})});VODS=v;'
};
