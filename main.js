fetch("data/football.json")
.then(response => response.json())
.then(data => {

    const nodes = data.nodes;

    const metrics = [
        "id",
        "appearance",
        "mins_played"
    ];

    const size = 260;
    const padding = 40;

    const x = {};
    const y = {};

    metrics.forEach(metric => {

        x[metric] = d3.scaleLinear()
            .domain(d3.extent(nodes, d => +d[metric]))
            .nice()
            .range([padding, size - padding]);

        y[metric] = d3.scaleLinear()
            .domain(d3.extent(nodes, d => +d[metric]))
            .nice()
            .range([size - padding, padding]);
    });

    const svg = d3.select("#chart")
        .append("svg")
        .attr("width", size * metrics.length + 120)
        .attr("height", size * metrics.length + 120)
        .append("g")
        .attr("transform", "translate(60,60)");

    const tooltip = d3.select("body")
        .append("div")
        .style("position", "absolute")
        .style("background", "white")
        .style("padding", "8px")
        .style("border", "1px solid #ccc")
        .style("border-radius", "4px")
        .style("display", "none");

    let activeBrush = null;

    const brush = d3.brush()
        .extent([
            [padding, padding],
            [size - padding, size - padding]
        ])
        .on("start", brushStarted)
        .on("brush", brushed)
        .on("end", brushEnded);

    // CLIP PATHS
    // CLIP PATHS
    svg.append("defs")
        .selectAll("clipPath")
        .data(metrics)
        .enter()
        .append("clipPath")
        .attr("id", (d, i) => `clip-${i}`)
        .append("rect")

        // EXPANDED SO BORDER CIRCLES ARE FULLY VISIBLE
        .attr("x", padding - 6)
        .attr("y", padding - 6)
        .attr("width", size - padding * 2 + 12)
        .attr("height", size - padding * 2 + 12);

    const cell = svg.selectAll(".cell")
        .data(cross(metrics, metrics))
        .enter()
        .append("g")
        .attr("class", "cell")
        .attr(
            "transform",
            d => `
                translate(
                    ${d.i * size},
                    ${(metrics.length - 1 - d.j) * size}
                )
            `
        );

    cell.append("rect")
        .attr("x", padding)
        .attr("y", padding)
        .attr("width", size - padding * 2)
        .attr("height", size - padding * 2)
        .attr("fill", "none")
        .attr("stroke", "#cccccc");

    cell.each(function(d) {

        const g = d3.select(this);

        // AXES

        if(d.j === 0){

            g.append("g")
                .attr(
                    "transform",
                    `translate(0,${size - padding})`
                )
                .call(
                    d3.axisBottom(x[d.x]).ticks(5)
                );
        }

        if(d.i === 0){

            g.append("g")
                .attr(
                    "transform",
                    `translate(${padding},0)`
                )
                .call(
                    d3.axisLeft(y[d.y]).ticks(5)
                );
        }

        // PLOT AREA
        const plot = g.append("g")
            .attr("clip-path", `url(#clip-${d.i})`);

        plot.selectAll("circle")
            .data(nodes)
            .enter()
            .append("circle")
            .attr("cx", p => x[d.x](p[d.x]))
            .attr("cy", p => y[d.y](p[d.y]))
            .attr("r", 5)
            .attr("fill", "steelblue")
            .attr("opacity", 0.7)

            .on("mouseover", function(event, p){

                tooltip
                    .style("display", "block")
                    .html(`
                        <strong>${p.label}</strong><br>
                        ID: ${p.id}<br>
                        Appearance: ${p.appearance}<br>
                        Minutes Played: ${p.mins_played}
                    `)
                    .style("left", (event.pageX + 10) + "px")
                    .style("top", (event.pageY - 20) + "px");
            })

            .on("mouseout", function(){

                tooltip.style("display", "none");
            });

        // BRUSH
        g.append("g")
            .call(brush);

        // LABELS
        if(d.i + d.j === metrics.length - 1){

            g.append("text")
                .attr("x", padding + 10)
                .attr("y", padding + 5)
                .style("font-size", "16px")
                .style("font-weight", "bold")
                .text(d.x);
        }

        g.datum(d);
    });

    function brushStarted() {

        if(activeBrush !== this){

            d3.select(activeBrush)
                .call(brush.move, null);

            activeBrush = this;
        }
    }

    function brushed(event, d) {

        if(!event.selection) return;

        const [[x0, y0], [x1, y1]] = event.selection;

        const selected = [];

        nodes.forEach(p => {

            const px = x[d.x](p[d.x]);
            const py = y[d.y](p[d.y]);

            if(
                px >= x0 &&
                px <= x1 &&
                py >= y0 &&
                py <= y1
            ){
                selected.push(p.label);
            }
        });

        svg.selectAll("circle")
            .attr("opacity", p =>
                selected.includes(p.label) ? 1 : 0.08
            )
            .attr("stroke", p =>
                selected.includes(p.label)
                    ? "black"
                    : "none"
            )
            .attr("stroke-width", p =>
                selected.includes(p.label)
                    ? 2
                    : 0
            );
    }

    function brushEnded(event) {

        if(event.selection) return;

        svg.selectAll("circle")
            .attr("opacity", 0.7)
            .attr("stroke", "none");
    }

    function cross(a, b) {

        const result = [];

        for(let i = 0; i < a.length; i++){

            for(let j = 0; j < b.length; j++){

                let xMetric = a[i];
                let yMetric = b[j];

                // SWAP TOP-LEFT WITH BOTTOM-RIGHT

                if(i === 0 && j === 0){

                    xMetric = "mins_played";
                    yMetric = "mins_played";
                }

                else if(i === 2 && j === 2){

                    xMetric = "id";
                    yMetric = "id";
                }

                result.push({
                    x: xMetric,
                    i: i,
                    y: yMetric,
                    j: j
                });
            }
        }

        return result;
    }

});