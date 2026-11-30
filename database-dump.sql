--
-- PostgreSQL database dump
--

\restrict mJk7VtaO7UwMQxOASWTujBJ7dh3yYLLJ7lXBXBAuITdeyFyMHtiAcv5c8wZJvVh

-- Dumped from database version 16.15
-- Dumped by pg_dump version 16.15

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: Anime; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."Anime" (
    id integer NOT NULL,
    "idMal" integer,
    "titleRomaji" text NOT NULL,
    "titleEnglish" text,
    "titleNative" text,
    "coverImage" text NOT NULL,
    "bannerImage" text,
    description text,
    "episodeCount" integer,
    duration integer,
    status text,
    season text,
    "seasonYear" integer,
    "averageScore" integer,
    "meanScore" integer,
    popularity integer,
    genres text[],
    studios text[],
    source text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


ALTER TABLE public."Anime" OWNER TO postgres;

--
-- Name: Episode; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."Episode" (
    id integer NOT NULL,
    "animeId" integer NOT NULL,
    number integer NOT NULL,
    title text,
    "titleJapanese" text,
    thumbnail text,
    duration integer,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public."Episode" OWNER TO postgres;

--
-- Name: EpisodeSource; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."EpisodeSource" (
    id text NOT NULL,
    "episodeId" integer NOT NULL,
    provider text NOT NULL,
    url text NOT NULL,
    quality text,
    "isM3U8" boolean DEFAULT false NOT NULL,
    language text
);


ALTER TABLE public."EpisodeSource" OWNER TO postgres;

--
-- Name: Episode_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public."Episode_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public."Episode_id_seq" OWNER TO postgres;

--
-- Name: Episode_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public."Episode_id_seq" OWNED BY public."Episode".id;


--
-- Name: Favorite; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."Favorite" (
    id text NOT NULL,
    "userId" text NOT NULL,
    "animeId" integer NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public."Favorite" OWNER TO postgres;

--
-- Name: Review; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."Review" (
    id text NOT NULL,
    "userId" text NOT NULL,
    "animeId" integer NOT NULL,
    rating integer,
    content text,
    "containsSpoiler" boolean DEFAULT false NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


ALTER TABLE public."Review" OWNER TO postgres;

--
-- Name: User; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."User" (
    id text NOT NULL,
    email text NOT NULL,
    name text,
    "passwordHash" text NOT NULL,
    avatar text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public."User" OWNER TO postgres;

--
-- Name: WatchHistory; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."WatchHistory" (
    id text NOT NULL,
    "userId" text NOT NULL,
    "animeId" integer NOT NULL,
    "episodeNumber" integer NOT NULL,
    progress integer DEFAULT 0 NOT NULL,
    duration integer,
    completed boolean DEFAULT false NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


ALTER TABLE public."WatchHistory" OWNER TO postgres;

--
-- Name: Watchlist; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."Watchlist" (
    id text NOT NULL,
    "userId" text NOT NULL,
    "animeId" integer NOT NULL,
    status text DEFAULT 'plan_to_watch'::text NOT NULL,
    progress integer,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


ALTER TABLE public."Watchlist" OWNER TO postgres;

--
-- Name: Episode id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Episode" ALTER COLUMN id SET DEFAULT nextval('public."Episode_id_seq"'::regclass);


--
-- Data for Name: Anime; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public."Anime" (id, "idMal", "titleRomaji", "titleEnglish", "titleNative", "coverImage", "bannerImage", description, "episodeCount", duration, status, season, "seasonYear", "averageScore", "meanScore", popularity, genres, studios, source, "createdAt", "updatedAt") FROM stdin;
142481	\N	Yowamushi Pedal Limit Break	\N	\N	https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/bx142481-eWLX6PtcvlYl.jpg	\N	\N	\N	\N	FINISHED	\N	2022	\N	\N	\N	{}	\N	\N	2026-10-02 17:04:05.022	2026-10-02 17:04:05.022
99476	\N	Yowamushi Pedal Glory Line	\N	\N	https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/bx99476-iKxjBWYZmDYl.jpg	\N	\N	\N	\N	RELEASING	\N	\N	\N	\N	\N	\N	\N	\N	2026-10-02 17:04:57.714	2026-10-02 17:05:57.716
\.


--
-- Data for Name: Episode; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public."Episode" (id, "animeId", number, title, "titleJapanese", thumbnail, duration, "createdAt") FROM stdin;
\.


--
-- Data for Name: EpisodeSource; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public."EpisodeSource" (id, "episodeId", provider, url, quality, "isM3U8", language) FROM stdin;
\.


--
-- Data for Name: Favorite; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public."Favorite" (id, "userId", "animeId", "createdAt") FROM stdin;
\.


--
-- Data for Name: Review; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public."Review" (id, "userId", "animeId", rating, content, "containsSpoiler", "createdAt", "updatedAt") FROM stdin;
\.


--
-- Data for Name: User; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public."User" (id, email, name, "passwordHash", avatar, "createdAt") FROM stdin;
cmujydwkz0000orwaneghn5fh	x1@t.co	t	$2b$10$abcdefghijklmnopqrstuv	\N	2026-09-27 15:08:13.236
cmujyfyje0001orwarywd7u6f	uat1790521788@test.com	UAT	$2b$10$F8M0ovIeoR3KznLYJMZAWO9QrgPx7G6uMpVy4Vb0BYPj3mhWlELZ6	\N	2026-09-27 15:09:49.082
cmur7picn00009miyhqee2eka	gusti6877@gmail.com	PetaniSemangka	$2b$10$BvY5eDYLpM72cvYmvfEoX.Hrlp/0FGoUn6Ehh2sIe5pJid.xAgXDK	\N	2026-10-02 17:03:34.439
cmx39ger80000y5jo2lq3acwx	acc1796042707@test.co	AccTest	$2b$10$z8zWn2FGLJLfrBJr83OVFunCDA.55Ks6OpbGv.G9QjtFe8TMkvYPm	\N	2026-11-30 12:45:07.893
\.


--
-- Data for Name: WatchHistory; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public."WatchHistory" (id, "userId", "animeId", "episodeNumber", progress, duration, completed, "createdAt", "updatedAt") FROM stdin;
cmur7raly00059miy2ueguhy9	cmur7picn00009miyhqee2eka	99476	25	28	1415	f	2026-10-02 17:04:57.714	2026-10-02 17:05:57.716
\.


--
-- Data for Name: Watchlist; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public."Watchlist" (id, "userId", "animeId", status, progress, "createdAt", "updatedAt") FROM stdin;
cmur7q5yd00039miy4l08t0ah	cmur7picn00009miyhqee2eka	142481	plan_to_watch	\N	2026-10-02 17:04:05.03	2026-10-02 17:04:05.03
\.


--
-- Name: Episode_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public."Episode_id_seq"', 1, false);


--
-- Name: Anime Anime_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Anime"
    ADD CONSTRAINT "Anime_pkey" PRIMARY KEY (id);


--
-- Name: EpisodeSource EpisodeSource_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."EpisodeSource"
    ADD CONSTRAINT "EpisodeSource_pkey" PRIMARY KEY (id);


--
-- Name: Episode Episode_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Episode"
    ADD CONSTRAINT "Episode_pkey" PRIMARY KEY (id);


--
-- Name: Favorite Favorite_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Favorite"
    ADD CONSTRAINT "Favorite_pkey" PRIMARY KEY (id);


--
-- Name: Review Review_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Review"
    ADD CONSTRAINT "Review_pkey" PRIMARY KEY (id);


--
-- Name: User User_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."User"
    ADD CONSTRAINT "User_pkey" PRIMARY KEY (id);


--
-- Name: WatchHistory WatchHistory_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."WatchHistory"
    ADD CONSTRAINT "WatchHistory_pkey" PRIMARY KEY (id);


--
-- Name: Watchlist Watchlist_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Watchlist"
    ADD CONSTRAINT "Watchlist_pkey" PRIMARY KEY (id);


--
-- Name: Anime_averageScore_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "Anime_averageScore_idx" ON public."Anime" USING btree ("averageScore" DESC);


--
-- Name: Anime_idMal_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX "Anime_idMal_key" ON public."Anime" USING btree ("idMal");


--
-- Name: Anime_seasonYear_season_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "Anime_seasonYear_season_idx" ON public."Anime" USING btree ("seasonYear", season);


--
-- Name: Anime_status_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "Anime_status_idx" ON public."Anime" USING btree (status);


--
-- Name: Anime_titleRomaji_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "Anime_titleRomaji_idx" ON public."Anime" USING btree ("titleRomaji");


--
-- Name: EpisodeSource_episodeId_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "EpisodeSource_episodeId_idx" ON public."EpisodeSource" USING btree ("episodeId");


--
-- Name: Episode_animeId_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "Episode_animeId_idx" ON public."Episode" USING btree ("animeId");


--
-- Name: Episode_animeId_number_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX "Episode_animeId_number_key" ON public."Episode" USING btree ("animeId", number);


--
-- Name: Favorite_userId_animeId_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX "Favorite_userId_animeId_key" ON public."Favorite" USING btree ("userId", "animeId");


--
-- Name: Review_animeId_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "Review_animeId_idx" ON public."Review" USING btree ("animeId");


--
-- Name: Review_userId_animeId_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX "Review_userId_animeId_key" ON public."Review" USING btree ("userId", "animeId");


--
-- Name: User_email_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX "User_email_key" ON public."User" USING btree (email);


--
-- Name: WatchHistory_userId_animeId_episodeNumber_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX "WatchHistory_userId_animeId_episodeNumber_key" ON public."WatchHistory" USING btree ("userId", "animeId", "episodeNumber");


--
-- Name: WatchHistory_userId_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "WatchHistory_userId_idx" ON public."WatchHistory" USING btree ("userId");


--
-- Name: Watchlist_userId_animeId_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX "Watchlist_userId_animeId_key" ON public."Watchlist" USING btree ("userId", "animeId");


--
-- Name: Watchlist_userId_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "Watchlist_userId_idx" ON public."Watchlist" USING btree ("userId");


--
-- Name: EpisodeSource EpisodeSource_episodeId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."EpisodeSource"
    ADD CONSTRAINT "EpisodeSource_episodeId_fkey" FOREIGN KEY ("episodeId") REFERENCES public."Episode"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: Episode Episode_animeId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Episode"
    ADD CONSTRAINT "Episode_animeId_fkey" FOREIGN KEY ("animeId") REFERENCES public."Anime"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: Favorite Favorite_animeId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Favorite"
    ADD CONSTRAINT "Favorite_animeId_fkey" FOREIGN KEY ("animeId") REFERENCES public."Anime"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: Favorite Favorite_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Favorite"
    ADD CONSTRAINT "Favorite_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: Review Review_animeId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Review"
    ADD CONSTRAINT "Review_animeId_fkey" FOREIGN KEY ("animeId") REFERENCES public."Anime"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: Review Review_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Review"
    ADD CONSTRAINT "Review_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: WatchHistory WatchHistory_animeId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."WatchHistory"
    ADD CONSTRAINT "WatchHistory_animeId_fkey" FOREIGN KEY ("animeId") REFERENCES public."Anime"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: WatchHistory WatchHistory_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."WatchHistory"
    ADD CONSTRAINT "WatchHistory_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: Watchlist Watchlist_animeId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Watchlist"
    ADD CONSTRAINT "Watchlist_animeId_fkey" FOREIGN KEY ("animeId") REFERENCES public."Anime"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: Watchlist Watchlist_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Watchlist"
    ADD CONSTRAINT "Watchlist_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- PostgreSQL database dump complete
--

\unrestrict mJk7VtaO7UwMQxOASWTujBJ7dh3yYLLJ7lXBXBAuITdeyFyMHtiAcv5c8wZJvVh

