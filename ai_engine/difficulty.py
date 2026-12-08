from random import SystemRandom

LEVELS = ('Beginner','Intermediate','Advanced','Expert')

def package_level(ctc):
    return 'Beginner' if ctc < 5 else 'Intermediate' if ctc < 12 else 'Advanced' if ctc < 20 else 'Expert'

def select_questions(bank, level):
    # Existing bank is ordered roughly by topic complexity, not empirically calibrated.
    rng = SystemRandom()
    groups = [list(bank[:8]), list(bank[8:16]), list(bank[16:])]
    for group in groups: rng.shuffle(group)
    order = {'Beginner':(0,1,2),'Intermediate':(1,0,2),'Advanced':(2,1,0),'Expert':(2,1,0)}[level]
    result=[]
    for idx in order:
        for q, ref, keys in groups[idx]:
            if level == 'Beginner': q += ' Give a simple example.'
            elif level == 'Advanced': q += ' Describe a practical scenario and a limitation.'
            elif level == 'Expert': q += ' Explain trade-offs, failure cases and how you would evaluate your approach in a real project.'
            result.append([q,ref,keys])
    return result
