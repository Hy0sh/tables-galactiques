use std::collections::BTreeMap;

use serde::{Deserialize, Serialize};

/// Table number standing for "every table at once" (the black hole).
const MIX: u32 = 0;

#[derive(Clone, Copy, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Galaxy {
    Mult,
    Add,
}

/// With a hole, `b` is the number to find: 5 × ? = 40.
#[derive(Clone, Copy, Debug, Serialize)]
pub struct Question {
    pub a: u32,
    pub b: u32,
    pub galaxy: Galaxy,
    pub hole: bool,
}

/// How often each "a-b" pair was missed lately, kept from one race to the next.
pub type Mistakes = BTreeMap<String, u32>;

fn solve(galaxy: Galaxy, a: u32, b: u32) -> u32 {
    match galaxy {
        Galaxy::Mult => a * b,
        Galaxy::Add => a + b,
    }
}

fn weight(galaxy: Galaxy, a: u32, b: u32, mistakes: &Mistakes) -> u32 {
    // 6 to 9 are the multiplications that need practice the most.
    let hard = |n: u32| {
        if galaxy == Galaxy::Mult && (6..=9).contains(&n) {
            2
        } else {
            1
        }
    };
    let missed = mistakes
        .get(&format!("{a}-{b}"))
        .copied()
        .unwrap_or(0)
        .min(3);
    hard(a) * hard(b) * (1 + 2 * missed)
}

/// Draws a whole race at once, so that the game never waits between two answers.
pub fn draw(
    galaxy: Galaxy,
    table: u32,
    holes: bool,
    mistakes: &Mistakes,
    count: usize,
) -> Vec<Question> {
    let tables = if table == MIX { 2..=10 } else { table..=table };
    let first = if galaxy == Galaxy::Add { 1 } else { 2 };
    let pairs: Vec<(u32, u32, u32)> = tables
        .flat_map(|a| (first..=10).map(move |b| (a, b)))
        .map(|(a, b)| (a, b, weight(galaxy, a, b, mistakes)))
        .collect();

    let mut previous = None;
    (0..count)
        .map(|_| {
            // Never the same result twice in a row.
            let open = || {
                pairs
                    .iter()
                    .filter(|(a, b, _)| Some(solve(galaxy, *a, *b)) != previous)
            };
            let mut roll = rand::random_range(0..open().map(|p| p.2).sum());
            let &(a, b, _) = open()
                .find(|p| {
                    let hit = roll < p.2;
                    roll = roll.saturating_sub(p.2);
                    hit
                })
                .expect("the roll is below the total weight");
            previous = Some(solve(galaxy, a, b));
            Question {
                a,
                b,
                galaxy,
                hole: holes && rand::random_ratio(1, 3),
            }
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn stays_in_the_table_and_never_repeats_a_result() {
        for galaxy in [Galaxy::Mult, Galaxy::Add] {
            for table in [0, 2, 7, 10] {
                let race = draw(galaxy, table, true, &Mistakes::new(), 500);
                assert!(race.iter().all(|q| table == MIX || q.a == table));
                assert!(
                    race.iter()
                        .all(|q| (1..=10).contains(&q.b) && (2..=10).contains(&q.a))
                );
                assert!(
                    race.windows(2)
                        .all(|w| solve(galaxy, w[0].a, w[0].b) != solve(galaxy, w[1].a, w[1].b))
                );
                assert!(race.iter().any(|q| q.hole) && race.iter().any(|q| !q.hole));
            }
        }
    }

    #[test]
    fn no_holes_unless_asked() {
        assert!(
            draw(Galaxy::Add, 5, false, &Mistakes::new(), 300)
                .iter()
                .all(|q| !q.hole)
        );
    }

    #[test]
    fn missed_pairs_come_back_more_often() {
        let count = |mistakes: &Mistakes| {
            draw(Galaxy::Mult, 7, false, mistakes, 5000)
                .iter()
                .filter(|q| q.b == 3)
                .count()
        };
        let missed = Mistakes::from([("7-3".to_string(), 3)]);
        assert!(count(&missed) > 2 * count(&Mistakes::new()));
    }
}
