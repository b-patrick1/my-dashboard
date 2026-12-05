Part 2: Technical & Design Reflection 

I had a technical issue, outside of my model definitions to overcome. I did not have the AI load the projects Malloy tools when I started to ask questions, so it could not even access my Malloy semantic model. After I fixed that, I was able to get some useful insights. Before the improved model, the AI guessed. I asked which model was more reliable three times, and each time it ignored my semantic model: it wrote its own source on the parquet file, redefined won_medal, used the hidden prediction columns directly, and invented its own measure names and its own _year >= 2000 filter. The numbers matched, but only because the logic happened to agree with mine. I then added definitions so it would not have to guess. Asked a similar question afterward, the AI queried olympians and returned a_precision, b_precision, precision_gap, and n_entries with no calculation of its own. 

| | Vega-Lite | React | Plotly |
|---|---|---|---|
| How long did it take to get right? | 1 try | 1 try | 3 tries total; I chose Plotly right away, then continued to edit it. |
| How does it look? | It looked nice, I just didn't think it went with my original dashboard page as well. | Super nice, very similar to Plotly. | Visually my favorite of the three. |
| How good is the mouse-over? | It did not have any mouse-over capabilities when it was first run. | The mouse-over was great. It listed the sample size, Model A vs. B precision, and the difference. | The mouse-over was great. It listed the sample size, Model A vs. B precision, and the difference. |
| What would make you choose it? | I would not choose Vega-Lite because it would take some extra instructions to add the mouse-over. | React and Plotly were the best options. They looked so similar, so I chose Plotly solely for aesthetics. | Plotly was my favorite as far as overall look, and it had the same capabilities as React. |

My mom, who is an accountant: she did not like how the Vega-Lite version required you to scroll down to see the whole graph. The other two options, React and Plotly showed the entire graph without having to scroll at all. This confirmed to me, that I should use Plotly. 

My friend who is a manager at Amazon, but used to play hockey: My friend wanted to specifically look into hockey within Model A and Model B.We kept the model threshold at 0.25 and changed the game year to the 2014 winter games. There was about a 10% gap in precision, favorable to model B. He preferred Plotly over Vega-Lite, because it had the mouse-over so he could investigate more information. 

I used chapter 24 to design my dashboard page. I included my filters, 3 KPIs, then my primary visuals. 

