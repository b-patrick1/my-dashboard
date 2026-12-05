# Olympics Analytics & Model Evaluation Dashboard

An interactive Malloy dashboard site built with `malloyyo` exploring Olympic athlete participation and medal results from Athens 1896 to Rio 2016, alongside a coach-focused evaluation of two medal-contender screening rules (**Model A** and **Model B**) on the 2000–2016 Games.

## Dataset

- **Files:** `docs/my_data_scored.parquet` (queried by [`semantic_model.malloy`](semantic_model.malloy) via source `olympians`) and `docs/my_data.parquet`
- **Source Link:** [Hugging Face — `bpatrick/olympics/my_data_zstd.parquet`](https://huggingface.co/datasets/bpatrick/olympics/resolve/main/my_data_zstd.parquet) (original model in [`semantic_model.malloynb`](https://mrtimo.github.io/malloynb/github/b-patrick1/malloy_assignment_4/blob/main/semantic_model.malloynb))
- **Step 3: Option A:** Kept the parquet files locally in `docs/` because the dataset is large, making local loading quicker than fetching over the network.
- **What One Row Means:** One row represents a single athlete's result in one Olympic event at a specific Games (`271,116` total rows spanning `1896`–`2016` across `Summer` and `Winter` Games). Team events produce one row per team member, so counts represent entries rather than medals awarded to nations.

## Models Added (Contender Screening Rules)

Both rules were built solely from Games before `2000` and are evaluated on Games from `2000`–`2016` (`is_evaluation_game`, where `is_test = 1`):

- **Model A (`flag_a`):** Baseline sport-level rule that flags every entry in the 10 sports with the highest pre-2000 medal rate (`pred_a = 1`).
- **Model B (`flag_b`):** Team-by-sport contender rule that flags entries whose team-by-sport medal score meets or exceeds `$B_THRESHOLD` (`score_b >= $B_THRESHOLD`, default `0.25`, adjustable from `0.05` to `0.60`).

See [`DECISION_BRIEF.md`](DECISION_BRIEF.md) for the full executive decision brief comparing Model A and Model B.

## Semantic Model Measures & Dimensions (`olympians`)

Defined in [`semantic_model.malloy`](semantic_model.malloy) and exported via [`index.malloy`](index.malloy):

### Dimensions
- `is_medalist` (`medal != 'NA'`), `is_gold` (`medal = 'Gold'`), `medal_status` (`'Medalist'` / `'No medal'`)
- `is_evaluation_game` (`is_test = 1`, Games 2000–2016)
- `flag_a` (`pred_a = 1`), `flag_b` (`score_b >= $B_THRESHOLD`)

### General Measures (All Games, 1896–2016)
- `athlete_count`: total athlete-event entries (`count(id)`)
- `medals`, `gold_medals`, `silver_medals`, `bronze_medals`
- `gold_percentage` (`gold_medals / medals`), `share_of_medals` (`medals / all(medals)`)
- `men_medals`, `women_medals`, `women_share` (`women_medals / medals`)

### Model Evaluation Measures (2000–2016 Evaluation Games Only)
- `n_entries`: evaluation entries (`count() { where: is_evaluation_game }`)
- `eval_medals`: evaluation entries that won a medal
- `medal_rate`: evaluation base rate (`eval_medals / n_entries`)
- **Model A:** `a_flagged`, `a_hits`, `a_precision` (`a_hits / a_flagged`), `a_recall` (`a_hits / eval_medals`), `a_lift` (`a_precision / medal_rate`)
- **Model B:** `b_flagged`, `b_hits`, `b_precision` (`b_hits / b_flagged`), `b_recall` (`b_hits / eval_medals`), `b_lift` (`b_precision / medal_rate`)
- **Model Comparison Gaps:** `precision_gap` (`b_precision - a_precision`), `recall_gap` (`b_recall - a_recall`), `lift_gap` (`b_lift - a_lift`)

## Dashboards

The landing page ([`dashboards/index.jsx`](dashboards/index.jsx)) links to two primary dashboards, and page tabs let you switch between them:

### 1. Main Dashboard — Model Evaluation (Coach View)
Implemented in [`dashboards/olympics.malloy`](dashboards/olympics.malloy) and [`dashboards/olympics.jsx`](dashboards/olympics.jsx) (with shared helpers in [`dashboards/model_eval_shared.js`](dashboards/model_eval_shared.js)):

- **Filter Menus (Givens):**
  - **Model B Threshold** (`B_THRESHOLD`): slider from `0.05` to `0.60` (default `0.25`)
  - **Team** (`EVAL_TEAM`): dropdown (`select`) across evaluation teams
  - **Game Year** (`EVAL_GAME_YEAR`): range slider (`2000`–`2016`)
- **KPI Scorecard (`olympics` query):** Three side-by-side Model B vs. Model A cards with `B − A` difference pills, sample size `n`, and small-sample warnings when `n < 30`:
  - **Precision** (`b_precision` vs. `a_precision`, `precision_gap`)
  - **Recall** (`b_recall` vs. `a_recall`, `recall_gap`)
  - **Lift vs. Guessing** (`b_lift` vs. `a_lift`, `lift_gap`, and base `medal_rate`)
- **Top 10 Sports Precision Chart (`by_sport_eval` query):** Plotly grouped horizontal bar chart comparing Model A (gray) and Model B (blue) across the 10 sports with the most evaluation entries, with a dynamically computed action title (`buildSportEvalTitle`), a subtitle explaining Model A's 10 preselected sports, and tooltips showing sample size `n`, Model A/B precision, and `precision_gap`.
- **Precision by Games Year (`by_year_eval` query):** Plotly line chart tracking Model A vs. Model B precision across every Summer and Winter Games from `2000` to `2016`, with tooltips showing `n_entries`, precisions, and `precision_gap`.

### 2. Historical Exploration (1896–2016)
Implemented in [`dashboards/olympics_history.malloy`](dashboards/olympics_history.malloy):

- **Filter Menus (Givens):** **Team** (`TEAM`), **Sport** (`SPORT`), **Season** (`SEASON`), **Sex** (`SEX`), and **Game Year** (`GAME_YEAR`, `1896`–`2016`)
- **KPI Tiles:** `gold_medals`, `silver_medals`, `bronze_medals`, and `gold_percentage`
- **Visuals:**
  - **Sport Share of Medals** (`share_of_medals` across top 15 sports)
  - **Most Gold-Heavy Sports** (`gold_percentage` across sports with at least `50` medals)
  - **Medals by Year** (`medals` across `game_year`)
  - **Medals by Sex Over Time** (`men_medals` vs. `women_medals` across `game_year`)
  - **Athletes by Sport** (top 10 sports by `athlete_count`)
  - **Top Athletes by Medals** (top 10 athletes by `medals`)
  - **Medal Distribution** (`medal_status` breakdown of medalists vs. non-medalists)

### 3. Standalone Sport Comparison Variants (Repository Only)
Included in the repository for side-by-side comparison of the top-10 sport precision chart across rendering approaches (omitted from the main landing page and `PageTabs`):
- **Plotly:** [`dashboards/model_eval_plotly.malloy`](dashboards/model_eval_plotly.malloy) + [`dashboards/model_eval_plotly.jsx`](dashboards/model_eval_plotly.jsx)
- **Vega-Lite (`<VegaChart>`):** [`model_eval_vega.malloy`](model_eval_vega.malloy) + [`model_eval_vega.jsx`](model_eval_vega.jsx)
- **Plain React (`useQuery`):** [`model_eval_react.malloy`](model_eval_react.malloy) + [`model_eval_react.jsx`](model_eval_react.jsx)

---

I initially had AI build a dashboard with no instructions just to test, and that did not output what I wanted. So creating a specific prompt was able to get me the results I wanted.
