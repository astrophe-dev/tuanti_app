CREATE TABLE players(owner TEXT PRIMARY KEY, nickname TEXT UNIQUE, visible INTEGER NOT NULL DEFAULT 0 CHECK(visible IN (0,1)), outfit TEXT NOT NULL DEFAULT 'classic', consent INTEGER CHECK(consent IN (0,1)));
CREATE TABLE challenges(owner TEXT NOT NULL, game INTEGER NOT NULL, ticket TEXT NOT NULL UNIQUE, answer TEXT NOT NULL, issued INTEGER NOT NULL, PRIMARY KEY(owner,game));
CREATE TABLE earnings(owner TEXT NOT NULL, ticket TEXT NOT NULL, game INTEGER NOT NULL, earned INTEGER NOT NULL, PRIMARY KEY(owner,ticket));
CREATE INDEX earn_history ON earnings(owner, earned);
CREATE TABLE wardrobe(owner TEXT NOT NULL, item TEXT NOT NULL, cost INTEGER NOT NULL CHECK(cost>0), PRIMARY KEY(owner,item));
CREATE VIEW balances AS SELECT p.owner,p.nickname,p.visible,p.outfit,p.consent,(SELECT count(*) FROM earnings e WHERE e.owner=p.owner) AS points,coalesce((SELECT sum(cost) FROM wardrobe w WHERE w.owner=p.owner),0) AS spent FROM players p;
